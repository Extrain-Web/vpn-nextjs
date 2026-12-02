import "server-only";
import { all, one, run, nowIso, tx } from "./db";
import { badRequest, conflict, HttpError, notFound, oneOf, str } from "./http";
import { randomDigits } from "./password";
import { changeBalance } from "./wallet";
import type { UserRow } from "./auth";
import type { Order, OrderStats, OrderStatus } from "@/lib/types";

interface OrderRow {
  id: string;
  user_id: number | null;
  customer_email: string;
  customer_contact: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price_ngn: number;
  total_ngn: number;
  total_usd: number;
  payment_method: string;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  admin_note: string;
  customer_name: string | null;
}

const ORDER_SELECT = "SELECT o.*, u.name AS customer_name FROM orders o LEFT JOIN users u ON u.id = o.user_id";

function attachCredentials(rows: OrderRow[], includeReplaced: boolean): Order[] {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(",");
  const items = all<{ order_id: string; content: string; status: string }>(
    `SELECT order_id, content, status FROM stock_items WHERE order_id IN (${placeholders}) ORDER BY id`,
    ...ids
  );
  const active = new Map<string, string[]>();
  const replaced = new Map<string, string[]>();
  for (const it of items) {
    const map = it.status === "replaced" ? replaced : active;
    if (!map.has(it.order_id)) map.set(it.order_id, []);
    map.get(it.order_id)!.push(it.content);
  }
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    customerEmail: r.customer_email,
    customerContact: r.customer_contact,
    productId: r.product_id,
    productName: r.product_name,
    quantity: r.quantity,
    unitPriceNGN: r.unit_price_ngn,
    totalNGN: r.total_ngn,
    totalUSD: r.total_usd,
    paymentMethod: r.payment_method,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    credentials: active.get(r.id) ?? [],
    ...(includeReplaced ? { replacedCredentials: replaced.get(r.id) ?? [] } : {}),
    adminNote: r.admin_note ?? "",
    customerName: r.customer_name ?? null,
  }));
}

export function getOrder(id: string, includeReplaced = true): Order {
  const row = one<OrderRow>(`${ORDER_SELECT} WHERE o.id = ?`, id);
  if (!row) throw notFound("Order not found.");
  return attachCredentials([row], includeReplaced)[0];
}

export function listUserOrders(userId: number): Order[] {
  const rows = all<OrderRow>(`${ORDER_SELECT} WHERE o.user_id = ? ORDER BY o.created_at DESC`, userId);
  return attachCredentials(rows, false);
}

export function listAllOrders(limit?: number): Order[] {
  const rows = all<OrderRow>(
    `${ORDER_SELECT} ORDER BY o.created_at DESC ${limit ? "LIMIT ?" : ""}`,
    ...(limit ? [limit] : [])
  );
  return attachCredentials(rows, true);
}

export function orderStats(): OrderStats {
  const r = one<{ total: number; delivered: number; replaced: number; refunded: number; volume: number | null }>(
    `SELECT COUNT(*) AS total,
       SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'Replaced' THEN 1 ELSE 0 END) AS replaced,
       SUM(CASE WHEN status = 'Refunded' THEN 1 ELSE 0 END) AS refunded,
       SUM(CASE WHEN status <> 'Refunded' THEN total_ngn ELSE 0 END) AS volume
     FROM orders`
  );
  return {
    total: Number(r?.total ?? 0),
    delivered: Number(r?.delivered ?? 0),
    replaced: Number(r?.replaced ?? 0),
    refunded: Number(r?.refunded ?? 0),
    volumeNGN: Number(r?.volume ?? 0),
  };
}

function newOrderId(): string {
  for (let i = 0; i < 10; i++) {
    const id = `ORD-${randomDigits(6)}`;
    if (!one("SELECT id FROM orders WHERE id = ?", id)) return id;
  }
  throw new Error("Could not allocate order id");
}

/**
 * Buys `quantity` units of a product with the customer's wallet balance.
 * Everything happens in one transaction: stock is reserved, money is deducted,
 * and the credentials are delivered instantly.
 */
export function purchaseWithWallet(user: UserRow, productId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw badRequest("Quantity must be between 1 and 100.");
  }
  return tx(() => {
    const product = one<{ id: string; name: string; price_ngn: number; price_usd: number; is_active: number }>(
      "SELECT id, name, price_ngn, price_usd, is_active FROM products WHERE id = ? AND deleted_at IS NULL",
      productId
    );
    if (!product || !product.is_active) throw notFound("This product is no longer available.");

    const items = all<{ id: number }>(
      "SELECT id FROM stock_items WHERE product_id = ? AND status = 'available' ORDER BY id LIMIT ?",
      productId,
      quantity
    );
    if (items.length === 0) throw conflict("Sorry, this product just went out of stock.", { stock: 0 });
    if (items.length < quantity) {
      throw conflict(`Only ${items.length} left in stock. Please reduce the quantity.`, { stock: items.length });
    }

    const totalNGN = product.price_ngn * quantity;
    const totalUSD = Math.round(product.price_usd * quantity * 100) / 100;
    const fresh = one<{ balance_ngn: number }>("SELECT balance_ngn FROM users WHERE id = ?", user.id);
    const balance = fresh?.balance_ngn ?? 0;
    if (balance < totalNGN) {
      throw new HttpError(402, "Insufficient wallet balance.", {
        code: "INSUFFICIENT_BALANCE",
        balanceNGN: balance,
        requiredNGN: totalNGN,
      });
    }

    const orderId = newOrderId();
    const now = nowIso();
    run(
      `INSERT INTO orders (id, user_id, customer_email, customer_contact, product_id, product_name, quantity,
        unit_price_ngn, total_ngn, total_usd, payment_method, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Wallet', 'Delivered', ?, ?)`,
      orderId,
      user.id,
      user.email,
      user.phone || "Web Checkout",
      product.id,
      product.name,
      quantity,
      product.price_ngn,
      totalNGN,
      totalUSD,
      now,
      now
    );
    for (const it of items) {
      run("UPDATE stock_items SET status = 'sold', order_id = ?, sold_at = ? WHERE id = ?", orderId, now, it.id);
    }
    const newBalance = changeBalance(user.id, -totalNGN, "purchase", orderId, product.name);
    return { order: getOrder(orderId, false), balanceNGN: newBalance };
  });
}

/**
 * Warranty replacement: swaps delivered credentials for fresh ones from the same product's inventory.
 * `credentialIndexes` selects which delivered credentials to replace (all when omitted).
 */
export function replaceOrderCredentials(orderId: string, credentialIndexes?: number[]) {
  return tx(() => {
    const order = one<OrderRow>("SELECT * FROM orders WHERE id = ?", orderId);
    if (!order) throw notFound("Order not found.");
    if (order.status === "Refunded") throw conflict("This order was refunded and cannot be replaced.");
    if (!order.product_id) throw conflict("The product for this order was removed. Refund the customer instead.");

    const delivered = all<{ id: number }>(
      "SELECT id FROM stock_items WHERE order_id = ? AND status = 'sold' ORDER BY id",
      orderId
    );
    const targets =
      credentialIndexes && credentialIndexes.length
        ? credentialIndexes.map((i) => delivered[i]).filter(Boolean)
        : delivered;
    if (!targets.length) throw badRequest("No delivered credentials selected for replacement.");

    const fresh = all<{ id: number }>(
      "SELECT id FROM stock_items WHERE product_id = ? AND status = 'available' ORDER BY id LIMIT ?",
      order.product_id,
      targets.length
    );
    if (fresh.length < targets.length) {
      throw conflict(
        `Not enough stock to replace (${fresh.length} available, ${targets.length} needed). Upload fresh logs for this product first.`
      );
    }
    const now = nowIso();
    for (const t of targets) run("UPDATE stock_items SET status = 'replaced' WHERE id = ?", t.id);
    for (const f of fresh) {
      run("UPDATE stock_items SET status = 'sold', order_id = ?, sold_at = ? WHERE id = ?", orderId, now, f.id);
    }
    run("UPDATE orders SET status = 'Replaced', updated_at = ? WHERE id = ?", now, orderId);
    return getOrder(orderId, true);
  });
}

export function refundOrder(orderId: string) {
  return tx(() => {
    const order = one<OrderRow>("SELECT * FROM orders WHERE id = ?", orderId);
    if (!order) throw notFound("Order not found.");
    if (order.status === "Refunded") throw conflict("This order has already been refunded.");
    if (!order.user_id) throw conflict("The customer account for this order no longer exists.");
    changeBalance(order.user_id, order.total_ngn, "refund", order.id, `Refund for ${order.product_name}`);
    run("UPDATE orders SET status = 'Refunded', updated_at = ? WHERE id = ?", nowIso(), orderId);
    return getOrder(orderId, true);
  });
}

/**
 * Admin edit: status (refunds go through refundOrder), customer contact, internal note
 * and the text of the delivered credentials.
 */
export function updateOrder(orderId: string, input: Record<string, unknown>): Order {
  return tx(() => {
    const order = one<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = ?", orderId);
    if (!order) throw notFound("Order not found.");

    if (input.status !== undefined && input.status !== order.status) {
      if (order.status === "Refunded") throw conflict("This order was refunded, so its status can no longer change.");
      const status = oneOf(input.status, "Status", ["Delivered", "Processing", "Replaced"] as const);
      run("UPDATE orders SET status = ? WHERE id = ?", status, orderId);
    }
    if (input.customerContact !== undefined) {
      run("UPDATE orders SET customer_contact = ? WHERE id = ?", str(input.customerContact, "Customer contact", { max: 120, optional: true }), orderId);
    }
    if (input.adminNote !== undefined) {
      run("UPDATE orders SET admin_note = ? WHERE id = ?", str(input.adminNote, "Admin note", { max: 2000, optional: true }), orderId);
    }
    if (input.credentials !== undefined) {
      if (!Array.isArray(input.credentials)) throw badRequest("Credentials must be a list.");
      const delivered = all<{ id: number }>(
        "SELECT id FROM stock_items WHERE order_id = ? AND status = 'sold' ORDER BY id",
        orderId
      );
      if (input.credentials.length !== delivered.length) {
        throw badRequest("The number of credentials changed. Reload the order and try again.");
      }
      delivered.forEach((item, i) => {
        const content = str((input.credentials as unknown[])[i], `Credential #${i + 1}`, { max: 1000 });
        run("UPDATE stock_items SET content = ? WHERE id = ?", content, item.id);
      });
    }
    run("UPDATE orders SET updated_at = ? WHERE id = ?", nowIso(), orderId);
    return getOrder(orderId, true);
  });
}

/** Removes the order record. Money is not moved — refund first if the customer should be paid back. */
export function deleteOrder(orderId: string) {
  const exists = one("SELECT id FROM orders WHERE id = ?", orderId);
  if (!exists) throw notFound("Order not found.");
  run("DELETE FROM orders WHERE id = ?", orderId);
}
