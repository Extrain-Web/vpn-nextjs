import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toDeposit } from "@/lib/server/serialize";

export const GET = route(async () => {
  await requireAdmin();
  const db = await getDb();
  const docs = await db.collection("deposits").find().sort({ createdAt: -1 }).limit(1000).toArray();
  return Response.json({ deposits: docs.map(toDeposit) });
});
