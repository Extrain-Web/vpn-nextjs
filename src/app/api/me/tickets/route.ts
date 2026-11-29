import { getDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toTicket } from "@/lib/server/serialize";

export const GET = route(async () => {
  const user = await requireUser();
  const db = await getDb();
  const docs = await db
    .collection("tickets")
    .find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
  return Response.json({ tickets: docs.map(toTicket) });
});
