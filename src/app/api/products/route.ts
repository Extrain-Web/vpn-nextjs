import { getDb } from "@/lib/server/db";
import { route } from "@/lib/server/http";
import { toProduct } from "@/lib/server/serialize";

export const GET = route(async () => {
  const db = await getDb();
  const docs = await db.collection("products").find().sort({ sortOrder: 1, createdAt: -1 }).toArray();
  return Response.json({ products: docs.map(toProduct) });
});
