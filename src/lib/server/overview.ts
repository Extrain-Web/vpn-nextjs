import "server-only";
import { one, all } from "./db";
import { listAllOrders } from "./orders";
import { listAllInquiries } from "./inquiries";
import type { AdminOverview } from "@/lib/types";

export function adminOverview(): AdminOverview {
  const revenue = one<{ total: number | null }>(
    "SELECT SUM(total_ngn) AS total FROM orders WHERE status <> 'Refunded'"
  );

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const startOfPrev = new Date(startOfMonth);
  startOfPrev.setUTCMonth(startOfPrev.getUTCMonth() - 1);

  const thisMonth = one<{ t: number | null }>(
    "SELECT SUM(total_ngn) AS t FROM orders WHERE status <> 'Refunded' AND created_at >= ?",
    startOfMonth.toISOString()
  );
  const prevMonth = one<{ t: number | null }>(
    "SELECT SUM(total_ngn) AS t FROM orders WHERE status <> 'Refunded' AND created_at >= ? AND created_at < ?",
    startOfPrev.toISOString(),
    startOfMonth.toISOString()
  );
  const cur = Number(thisMonth?.t ?? 0);
  const prev = Number(prevMonth?.t ?? 0);
  const revenueChangePct = prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null;

  const completed = one<{ c: number }>("SELECT COUNT(*) AS c FROM orders WHERE status IN ('Delivered','Replaced')");
  const products = one<{ c: number }>("SELECT COUNT(*) AS c FROM products WHERE deleted_at IS NULL AND is_active = 1");
  const categories = one<{ c: number }>("SELECT COUNT(*) AS c FROM categories");
  const inq = one<{ total: number; unread: number | null }>(
    "SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'Unread' THEN 1 ELSE 0 END) AS unread FROM inquiries"
  );
  const pending = one<{ c: number }>("SELECT COUNT(*) AS c FROM deposits WHERE status = 'Pending'");
  const customers = one<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'");

  const lowStock = all<{ id: string; name: string; category: string; stock: number }>(
    `SELECT p.id, p.name, p.category,
       (SELECT COUNT(*) FROM stock_items s WHERE s.product_id = p.id AND s.status = 'available') AS stock
     FROM products p WHERE p.deleted_at IS NULL AND p.is_active = 1
     ORDER BY stock ASC, p.name LIMIT 6`
  ).filter((p) => p.stock <= 2);

  return {
    totalRevenueNGN: Number(revenue?.total ?? 0),
    revenueChangePct,
    completedOrders: Number(completed?.c ?? 0),
    activeProducts: Number(products?.c ?? 0),
    categoriesCount: Number(categories?.c ?? 0),
    inquiriesTotal: Number(inq?.total ?? 0),
    inquiriesUnread: Number(inq?.unread ?? 0),
    pendingDeposits: Number(pending?.c ?? 0),
    customersCount: Number(customers?.c ?? 0),
    recentOrders: listAllOrders(5),
    recentInquiries: listAllInquiries(3),
    lowStock: lowStock.map((p) => ({ ...p, stock: Number(p.stock) })),
  };
}
