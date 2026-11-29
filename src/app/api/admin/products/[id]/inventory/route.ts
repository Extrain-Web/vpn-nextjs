import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route } from "@/lib/server/http";
import type { InventoryDoc } from "@/lib/server/inventory";
import { toProduct } from "@/lib/server/serialize";

type Ctx = { params: Promise<{ id: string }> };

// Bulk-upload credentials (one per line). Each line adds +1 stock.
export const POST = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const body = await readJson<{ lines?: unknown }>(req);
  const raw = Array.isArray(body.lines) ? body.lines : String(body.lines ?? "").split("\n");
  const lines = raw.map((l) => String(l).trim().slice(0, 1000)).filter(Boolean);
  if (lines.length === 0) throw new HttpError(400, "Paste at least one credential line.");
  if (lines.length > 5000) throw new HttpError(400, "Upload at most 5000 lines at a time.");

  const db = await getDb();
  const product = await db.collection("products").findOne({ id });
  if (!product) throw new HttpError(404, "Product not found.");

  const now = new Date();
  await db.collection<InventoryDoc>("inventory").insertMany(
    lines.map((value, i) => ({ productId: id, value, status: "available" as const, createdAt: new Date(now.getTime() + i) }))
  );
  const updated = await db
    .collection("products")
    .findOneAndUpdate({ id }, { $inc: { stock: lines.length } }, { returnDocument: "after" });
  return Response.json({ added: lines.length, product: toProduct(updated) });
});
