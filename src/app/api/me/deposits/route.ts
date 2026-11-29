import { getDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/http";
import { toDeposit } from "@/lib/server/serialize";

export const GET = route(async () => {
  const user = await requireUser();
  const db = await getDb();
  const docs = await db.collection("deposits").find({ userId: user._id }).sort({ createdAt: -1 }).limit(500).toArray();
  return Response.json({ deposits: docs.map(toDeposit) });
});
