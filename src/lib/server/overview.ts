import "server-only";
import { col } from "./db";
import { availableStockCounts } from "./catalog";
import { listAllOrders } from "./orders";
import { listAllInquiries } from "./inquiries";
import type { AdminOverview } from "@/lib/types";

async function revenueSince(from?: string, to?: string): Promise<number> {
  const created: Record<string, string> = {};
  if (from) created.$gte = from;
  if (to) created.$lt = to;
  const [r] = await (await col("orders"))
    .aggregate<{ t: number }>([
      { $match: { status: { $ne: "Refunded" }, ...(from || to ? { created_at: created } : {}) } },
      { $group: { _id: null, t: { $sum: "$total_ngn" } } },
    ])
    .toArray();
  return Number(r?.t ?? 0);
}

export async function adminOverview(): Promise<AdminOverview> {
  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);
  const startOfPrev = new Date(startOfMonth);
  startOfPrev.setUTCMonth(startOfPrev.getUTCMonth() - 1);

  const [orders, products, categories, inquiries, deposits, users] = await Promise.all([
    col("orders"),
    col<{ id: string; name: string; category: string }>("products"),
    col("categories"),
    col("inquiries"),
    col("deposits"),
    col("users"),
  ]);

  const [total, cur, prev, completed, activeProducts, categoriesCount, inquiriesTotal, inquiriesUnread, pendingDeposits, customersCount] =
    await Promise.all([
      revenueSince(),
      revenueSince(startOfMonth.toISOString()),
      revenueSince(startOfPrev.toISOString(), startOfMonth.toISOString()),
      orders.countDocuments({ status: { $in: ["Delivered", "Replaced"] } }),
      products.countDocuments({ deleted_at: null, is_active: 1 }),
      categories.countDocuments({}),
      inquiries.countDocuments({}),
      inquiries.countDocuments({ status: "Unread" }),
      deposits.countDocuments({ status: "Pending" }),
      users.countDocuments({ role: "customer" }),
    ]);
  const revenueChangePct = prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null;

  // Active products with the least stock (2 or fewer left)
  const active = await products
    .find({ deleted_at: null, is_active: 1 }, { projection: { _id: 0, id: 1, name: 1, category: 1 } })
    .toArray();
  const stock = await availableStockCounts(active.map((p) => p.id));
  const lowStock = active
    .map((p) => ({ id: p.id, name: p.name, category: p.category, stock: stock.get(p.id) ?? 0 }))
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))
    .slice(0, 6)
    .filter((p) => p.stock <= 2);

  const [recentOrders, recentInquiries] = await Promise.all([listAllOrders(5), listAllInquiries(3)]);

  return {
    totalRevenueNGN: total,
    revenueChangePct,
    completedOrders: completed,
    activeProducts,
    categoriesCount,
    inquiriesTotal,
    inquiriesUnread,
    pendingDeposits,
    customersCount,
    recentOrders,
    recentInquiries,
    lowStock,
  };
}
