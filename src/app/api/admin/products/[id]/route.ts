import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route } from "@/lib/server/http";
import { brandStyle, parseProductInput } from "@/lib/server/product-input";
import { toProduct } from "@/lib/server/serialize";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = parseProductInput(await readJson(req));
  const db = await getDb();
  const existing = await db.collection("products").findOne({ id });
  if (!existing) throw new HttpError(404, "Product not found.");
  const update = { ...input, ...(existing.brand !== input.brand ? brandStyle(input.brand) : {}), updatedAt: new Date() };
  const doc = await db.collection("products").findOneAndUpdate({ id }, { $set: update }, { returnDocument: "after" });
  return Response.json({ product: toProduct(doc) });
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const db = await getDb();
  const res = await db.collection("products").deleteOne({ id });
  if (res.deletedCount === 0) throw new HttpError(404, "Product not found.");
  // Unsold uploaded credentials for this product are removed too; sold ones stay for order history.
  await db.collection("inventory").deleteMany({ productId: id, status: "available" });
  return Response.json({ ok: true });
});
