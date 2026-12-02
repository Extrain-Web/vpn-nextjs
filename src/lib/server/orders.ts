import "server-only";
import { col, NO_ID, nowIso } from "./db";
import { badRequest, conflict, HttpError, notFound, oneOf, str } from "./http";
import { randomDigits } from "./password";
import { changeBalance } from "./wallet";
import type { UserRow } from "./auth";
import type { Order, OrderStats, OrderStatus } from "@/lib/types";

interface OrderDoc {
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
}

interface StockDoc {
  id: number;
  product_id: string;
  content: string;
  status: "available" | "sold" | "replaced";
  order_id: string | null;
  sold_at: string | null;
}

const orders = () => col<OrderDoc>("orders");
const stockItems = () => col<StockDoc>("stock_items");

async function attachCredentials(rows: OrderDoc[], includeReplaced: boolean): Promise<Order[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const userIds = [...new Set(rows.map((r) => r.user_id).filter((u): u is number => u !== null && u !== undefined))];
  const [items, users] = await Promise.all([
    (await stockItems())
      .find({ order_id: { $in: ids } }, { projection: { _id: 0, order_id: 1, content: 1, status: 1 } })
      .sort({ id: 1 })
      .toArray(),
    userIds.length
      ? (await col<{ id: number; name: string }>("users"))
          .find({ id: { $in: userIds } }, { projection: { _id: 0, id: 1, name: 1 } })
          .toArray()
      : Promise.resolve([]),
  ]);
  const names = new Map(users.map((u) => [u.id, u.name]));
  const active = new Map<string, string[]>();
  const replaced = new Map<string, string[]>();
  for (const it of items) {
    const map = it.status === "replaced" ? replaced : active;
    if (!map.has(it.order_id!)) map.set(it.order_id!, []);
    map.get(it.order_id!)!.push(it.content);
  }
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id ?? null,
    customerEmail: r.customer_email,
    customerContact: r.customer_contact,
    productId: r.product_id ?? null,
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
    customerName: (r.user_id != null ? names.get(r.user_id) : undefined) ?? null,
  }));
}

export async function getOrder(id: string, includeReplaced = true): Promise<Order> {
  const row = await (await orders()).findOne({ id }, NO_ID);
  if (!row) throw notFound("Order not found.");
  return (await attachCredentials([row], includeReplaced))[0];
}

export async function listUserOrders(userId: number): Promise<Order[]> {
  const rows = await (await orders()).find({ user_id: userId }, NO_ID).sort({ created_at: -1 }).toArray();
  return attachCredentials(rows, false);
}

export async function listAllOrders(limit?: number): Promise<Order[]> {
  const cursor = (await orders()).find({}, NO_ID).sort({ created_at: -1 });
  if (limit) cursor.limit(limit);
  return attachCredentials(await cursor.toArray(), true);
}

export async function orderStats(): Promise<OrderStats> {
  const [r] = await (await orders())
    .aggregate<{ total: number; delivered: number; replaced: number; refunded: number; volume: number }>([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "Delivered"] }, 1, 0] } },
          replaced: { $sum: { $cond: [{ $eq: ["$status", "Replaced"] }, 1, 0] } },
          refunded: { $sum: { $cond: [{ $eq: ["$status", "Refunded"] }, 1, 0] } },
          volume: { $sum: { $cond: [{ $ne: ["$status", "Refunded"] }, "$total_ngn", 0] } },
        },
      },
    ])
    .toArray();
  return {
    total: Number(r?.total ?? 0),
    delivered: Number(r?.delivered ?? 0),
    replaced: Number(r?.replaced ?? 0),
    refunded: Number(r?.refunded ?? 0),
    volumeNGN: Number(r?.volume ?? 0),
  };
}

async function newOrderId(): Promise<string> {
  const o = await orders();
  for (let i = 0; i < 10; i++) {
    const id = `ORD-${randomDigits(6)}`;
    if (!(await o.findOne({ id }, { projection: { _id: 1 } }))) return id;
  }
  throw new Error("Could not allocate order id");
}

/**
 * Atomically claims up to `count` available credentials of a product for an order.
 * Each claim is a single conditional update, so two buyers can never get the same credential.
 */
async function claimStock(productId: string, orderId: string, count: number, soldAt: string): Promise<number[]> {
  const stock = await stockItems();
  const claimed: number[] = [];
  for (let i = 0; i < count; i++) {
    const item = await stock.findOneAndUpdate(
      { product_id: productId, status: "available" },
      { $set: { status: "sold", order_id: orderId, sold_at: soldAt } },
      { sort: { id: 1 }, projection: { _id: 0, id: 1 } }
    );
    if (!item) break;
    claimed.push(item.id);
  }
  return claimed;
}

async function releaseStock(ids: number[]) {
  if (!ids.length) return;
  await (await stockItems()).updateMany(
    { id: { $in: ids } },
    { $set: { status: "available", order_id: null, sold_at: null } }
  );
}

/**
 * Buys `quantity` units of a product with the customer's wallet balance.
 * Stock is reserved and money is deducted atomically; if any step fails, the
 * earlier steps are rolled back. Credentials are delivered instantly.
 */
export async function purchaseWithWallet(user: UserRow, productId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw badRequest("Quantity must be between 1 and 100.");
  }
  const product = await (await col<{ id: string; name: string; price_ngn: number; price_usd: number; is_active: number }>("products")).findOne(
    { id: productId, deleted_at: null },
    NO_ID
  );
  if (!product || !product.is_active) throw notFound("This product is no longer available.");

  const stock = await stockItems();
  const available = await stock.countDocuments({ product_id: productId, status: "available" });
  if (available === 0) throw conflict("Sorry, this product just went out of stock.", { stock: 0 });
  if (available < quantity) {
    throw conflict(`Only ${available} left in stock. Please reduce the quantity.`, { stock: available });
  }

  const totalNGN = product.price_ngn * quantity;
  const totalUSD = Math.round(product.price_usd * quantity * 100) / 100;
  const insufficient = async () => {
    const fresh = await (await col<UserRow>("users")).findOne({ id: user.id }, { projection: { balance_ngn: 1 } });
    const balance = fresh?.balance_ngn ?? 0;
    return new HttpError(402, "Insufficient wallet balance.", {
      code: "INSUFFICIENT_BALANCE",
      balanceNGN: balance,
      requiredNGN: totalNGN,
    });
  };

  const fresh = await (await col<UserRow>("users")).findOne({ id: user.id }, { projection: { balance_ngn: 1 } });
  if ((fresh?.balance_ngn ?? 0) < totalNGN) throw await insufficient();

  const orderId = await newOrderId();
  const now = nowIso();

  // 1) reserve the credentials
  const claimed = await claimStock(productId, orderId, quantity, now);
  if (claimed.length < quantity) {
    await releaseStock(claimed);
    const left = await stock.countDocuments({ product_id: productId, status: "available" });
    if (left === 0) throw conflict("Sorry, this product just went out of stock.", { stock: 0 });
    throw conflict(`Only ${left} left in stock. Please reduce the quantity.`, { stock: left });
  }

  // 2) take the money (atomic, never below zero)
  let newBalance: number;
  try {
    newBalance = await changeBalance(user.id, -totalNGN, "purchase", orderId, product.name);
  } catch (err) {
    await releaseStock(claimed);
    if (err instanceof HttpError && err.status === 400) throw await insufficient();
    throw err;
  }

  // 3) record the order
  await (await orders()).insertOne({
    id: orderId,
    user_id: user.id,
    customer_email: user.email,
    customer_contact: user.phone || "Web Checkout",
    product_id: product.id,
    product_name: product.name,
    quantity,
    unit_price_ngn: product.price_ngn,
    total_ngn: totalNGN,
    total_usd: totalUSD,
    payment_method: "Wallet",
    status: "Delivered",
    admin_note: "",
    created_at: now,
    updated_at: now,
  });
  return { order: await getOrder(orderId, false), balanceNGN: newBalance };
}

/**
 * Warranty replacement: swaps delivered credentials for fresh ones from the same product's inventory.
 * `credentialIndexes` selects which delivered credentials to replace (all when omitted).
 */
export async function replaceOrderCredentials(orderId: string, credentialIndexes?: number[]) {
  const order = await (await orders()).findOne({ id: orderId }, NO_ID);
  if (!order) throw notFound("Order not found.");
  if (order.status === "Refunded") throw conflict("This order was refunded and cannot be replaced.");
  if (!order.product_id) throw conflict("The product for this order was removed. Refund the customer instead.");

  const stock = await stockItems();
  const delivered = await stock
    .find({ order_id: orderId, status: "sold" }, { projection: { _id: 0, id: 1 } })
    .sort({ id: 1 })
    .toArray();
  const targets =
    credentialIndexes && credentialIndexes.length
      ? credentialIndexes.map((i) => delivered[i]).filter(Boolean)
      : delivered;
  if (!targets.length) throw badRequest("No delivered credentials selected for replacement.");

  const notEnough = (have: number) =>
    conflict(
      `Not enough stock to replace (${have} available, ${targets.length} needed). Upload fresh logs for this product first.`
    );
  const available = await stock.countDocuments({ product_id: order.product_id, status: "available" });
  if (available < targets.length) throw notEnough(available);

  const now = nowIso();
  const claimed = await claimStock(order.product_id, orderId, targets.length, now);
  if (claimed.length < targets.length) {
    await releaseStock(claimed);
    throw notEnough(claimed.length);
  }
  await stock.updateMany({ id: { $in: targets.map((t) => t.id) } }, { $set: { status: "replaced" } });
  await (await orders()).updateOne({ id: orderId }, { $set: { status: "Replaced", updated_at: now } });
  return getOrder(orderId, true);
}

export async function refundOrder(orderId: string) {
  const o = await orders();
  const order = await o.findOne({ id: orderId }, NO_ID);
  if (!order) throw notFound("Order not found.");
  if (order.status === "Refunded") throw conflict("This order has already been refunded.");
  if (!order.user_id) throw conflict("The customer account for this order no longer exists.");

  // Flip the status first (atomically) so a double click can never refund twice.
  const flipped = await o.findOneAndUpdate(
    { id: orderId, status: { $ne: "Refunded" } },
    { $set: { status: "Refunded", updated_at: nowIso() } },
    { projection: { _id: 0, status: 1 } }
  );
  if (!flipped) throw conflict("This order has already been refunded.");
  try {
    await changeBalance(order.user_id, order.total_ngn, "refund", order.id, `Refund for ${order.product_name}`);
  } catch (err) {
    await o.updateOne({ id: orderId }, { $set: { status: flipped.status, updated_at: order.updated_at } });
    throw err;
  }
  return getOrder(orderId, true);
}

/**
 * Admin edit: status (refunds go through refundOrder), customer contact, internal note
 * and the text of the delivered credentials.
 */
export async function updateOrder(orderId: string, input: Record<string, unknown>): Promise<Order> {
  const o = await orders();
  const order = await o.findOne({ id: orderId }, { projection: { _id: 0, status: 1 } });
  if (!order) throw notFound("Order not found.");

  // Validate everything first so a bad field changes nothing.
  const set: Partial<OrderDoc> = {};
  if (input.status !== undefined && input.status !== order.status) {
    if (order.status === "Refunded") throw conflict("This order was refunded, so its status can no longer change.");
    set.status = oneOf(input.status, "Status", ["Delivered", "Processing", "Replaced"] as const);
  }
  if (input.customerContact !== undefined) {
    set.customer_contact = str(input.customerContact, "Customer contact", { max: 120, optional: true });
  }
  if (input.adminNote !== undefined) {
    set.admin_note = str(input.adminNote, "Admin note", { max: 2000, optional: true });
  }
  let credentialUpdates: { id: number; content: string }[] = [];
  if (input.credentials !== undefined) {
    if (!Array.isArray(input.credentials)) throw badRequest("Credentials must be a list.");
    const delivered = await (await stockItems())
      .find({ order_id: orderId, status: "sold" }, { projection: { _id: 0, id: 1 } })
      .sort({ id: 1 })
      .toArray();
    if (input.credentials.length !== delivered.length) {
      throw badRequest("The number of credentials changed. Reload the order and try again.");
    }
    credentialUpdates = delivered.map((item, i) => ({
      id: item.id,
      content: str((input.credentials as unknown[])[i], `Credential #${i + 1}`, { max: 1000 }),
    }));
  }

  if (credentialUpdates.length) {
    await (await stockItems()).bulkWrite(
      credentialUpdates.map((c) => ({ updateOne: { filter: { id: c.id }, update: { $set: { content: c.content } } } }))
    );
  }
  await o.updateOne({ id: orderId }, { $set: { ...set, updated_at: nowIso() } });
  return getOrder(orderId, true);
}

/** Removes the order record. Money is not moved — refund first if the customer should be paid back. */
export async function deleteOrder(orderId: string) {
  const o = await orders();
  const res = await o.deleteOne({ id: orderId });
  if (!res.deletedCount) throw notFound("Order not found.");
  // Same as the old foreign key (ON DELETE SET NULL): credentials stay, unlinked from the order.
  await (await stockItems()).updateMany({ order_id: orderId }, { $set: { order_id: null } });
}
