import { route, readJson, num, str, rateLimit } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { listUserOrders, purchaseWithWallet } from "@/lib/server/orders";

export const GET = route(async () => {
  const user = await requireUser();
  return { orders: listUserOrders(user.id) };
});

/** Instant checkout with wallet balance. */
export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`purchase:${user.id}`, 30, 60_000);
  const body = await readJson(req);
  const productId = str(body.productId, "Product", { max: 80 });
  const quantity = num(body.quantity ?? 1, "Quantity", { min: 1, max: 100, integer: true });
  return purchaseWithWallet(user, productId, quantity);
});
