import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toOrder, toProduct, toTicket } from "@/lib/server/serialize";

export const GET = route(async () => {
  await requireAdmin();
  const db = await getDb();
  const orders = db.collection("orders");
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [revenueAll, revenueMonth, ordersCount, productsCount, categories, ticketsCount, unreadTickets, pendingDeposits, customers, recentOrders, recentTickets, lowStock] =
    await Promise.all([
      orders.aggregate([{ $match: { status: { $ne: "Refunded" } } }, { $group: { _id: null, t: { $sum: "$totalNGN" } } }]).toArray(),
      orders
        .aggregate([{ $match: { status: { $ne: "Refunded" }, createdAt: { $gte: monthStart } } }, { $group: { _id: null, t: { $sum: "$totalNGN" } } }])
        .toArray(),
      orders.countDocuments({ status: { $ne: "Refunded" } }),
      db.collection("products").countDocuments(),
      db.collection("products").distinct("category"),
      db.collection("tickets").countDocuments(),
      db.collection("tickets").countDocuments({ status: "Unread" }),
      db.collection("deposits").countDocuments({ status: "Pending" }),
      db.collection("users").countDocuments({ role: "customer" }),
      orders.find().sort({ createdAt: -1 }).limit(5).toArray(),
      db.collection("tickets").find().sort({ createdAt: -1 }).limit(3).toArray(),
      db.collection("products").find({ stock: { $lte: 2 } }).sort({ stock: 1 }).limit(6).toArray(),
    ]);

  return Response.json({
    revenueNGN: revenueAll[0]?.t ?? 0,
    revenueMonthNGN: revenueMonth[0]?.t ?? 0,
    ordersCount,
    productsCount,
    categoriesCount: categories.length,
    ticketsCount,
    unreadTickets,
    pendingDeposits,
    customers,
    recentOrders: recentOrders.map(toOrder),
    recentTickets: recentTickets.map(toTicket),
    lowStock: lowStock.map(toProduct),
  });
});
