import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route, str } from "@/lib/server/http";
import { takeCredentials } from "@/lib/server/inventory";
import { toOrder } from "@/lib/server/serialize";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Admin order actions:
 *  - "deliver": complete a Processing order (missing credentials)
 *  - "replace": warranty replacement with fresh credentials
 *  - "refund":  mark refunded and return the money to the customer's wallet
 * Credentials come from the product's uploaded pool, or from `credentials` typed by the admin.
 */
export const POST = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const body = await readJson<{ action?: string; credentials?: unknown }>(req);
  const action = str(body.action, 20);
  const manual = (Array.isArray(body.credentials) ? body.credentials : String(body.credentials ?? "").split("\n"))
    .map((l) => String(l).trim())
    .filter(Boolean);

  const db = await getDb();
  const orders = db.collection("orders");
  const order = await orders.findOne({ id });
  if (!order) throw new HttpError(404, "Order not found.");

  if (action === "refund") {
    const res = await orders.findOneAndUpdate(
      { id, status: { $ne: "Refunded" } },
      { $set: { status: "Refunded", refundedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!res) throw new HttpError(409, "This order is already refunded.");
    if (order.userId) {
      await db.collection("users").updateOne({ _id: order.userId }, { $inc: { walletNGN: order.totalNGN } });
    }
    return Response.json({ order: toOrder(res) });
  }

  if (action !== "deliver" && action !== "replace") throw new HttpError(400, "Unknown action.");
  if (order.status === "Refunded") throw new HttpError(409, "This order was refunded.");

  const needed = action === "deliver" ? order.quantity - (order.credentials?.length ?? 0) : order.quantity;
  if (needed <= 0) throw new HttpError(409, "This order already has all its credentials.");

  let fresh: string[];
  if (manual.length > 0) {
    fresh = manual;
  } else {
    fresh = await takeCredentials(db, order.productId, needed, order.id);
    if (fresh.length < needed) {
      // Put back what we took and ask the admin to type the credentials.
      if (fresh.length) {
        await db
          .collection("inventory")
          .updateMany(
            { productId: order.productId, orderId: order.id, value: { $in: fresh }, status: "sold" },
            { $set: { status: "available" }, $unset: { orderId: "", soldAt: "" } }
          );
      }
      return Response.json(
        {
          error: `Only ${fresh.length} of ${needed} credentials are in the uploaded pool. Type them manually or bulk-upload more.`,
          code: "NEED_MANUAL",
          needed,
        },
        { status: 409 }
      );
    }
    if (action === "replace") {
      // Replacement uses up extra stock.
      await db.collection("products").updateOne({ id: order.productId }, [
        { $set: { stock: { $max: [0, { $subtract: ["$stock", fresh.length] }] } } },
      ]);
    }
  }

  const update =
    action === "deliver"
      ? { status: "Delivered", credentials: [...(order.credentials ?? []), ...fresh] }
      : { status: "Replaced", credentials: fresh, previousCredentials: order.credentials ?? [] };
  const res = await orders.findOneAndUpdate({ id }, { $set: { ...update, updatedAt: new Date() } }, { returnDocument: "after" });
  return Response.json({ order: toOrder(res) });
});
