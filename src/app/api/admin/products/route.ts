import { randomBytes } from "crypto";
import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { readJson, route } from "@/lib/server/http";
import { availableCounts } from "@/lib/server/inventory";
import { brandStyle, parseProductInput } from "@/lib/server/product-input";
import { toProduct } from "@/lib/server/serialize";

export const GET = route(async () => {
  await requireAdmin();
  const db = await getDb();
  const [docs, pool] = await Promise.all([
    db.collection("products").find().sort({ sortOrder: 1, createdAt: -1 }).toArray(),
    availableCounts(db),
  ]);
  return Response.json({
    products: docs.map((d) => ({ ...toProduct(d), poolCount: pool[d.id] ?? 0 })),
  });
});

export const POST = route(async (req) => {
  await requireAdmin();
  const input = parseProductInput(await readJson(req));
  const db = await getDb();
  // New products go to the top of the list.
  const first = await db.collection("products").find().sort({ sortOrder: 1 }).limit(1).next();
  const doc = {
    id: `p-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`,
    ...input,
    ...brandStyle(input.brand),
    sortOrder: (first?.sortOrder ?? 0) - 1,
    createdAt: new Date(),
  };
  await db.collection("products").insertOne(doc);
  return Response.json({ product: { ...toProduct(doc), poolCount: 0 } });
});
