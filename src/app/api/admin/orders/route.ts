import { route } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { listAllOrders, orderStats } from "@/lib/server/orders";

export const GET = route(async () => {
  await requireAdmin();
  return { orders: await listAllOrders(), stats: await orderStats() };
});
