import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toTicket } from "@/lib/server/serialize";

export const GET = route(async () => {
  await requireAdmin();
  const db = await getDb();
  const docs = await db.collection("tickets").find().sort({ createdAt: -1 }).limit(1000).toArray();
  return Response.json({ tickets: docs.map(toTicket) });
});
