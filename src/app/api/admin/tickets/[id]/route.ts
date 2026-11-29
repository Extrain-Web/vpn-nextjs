import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route, str } from "@/lib/server/http";
import { toTicket } from "@/lib/server/serialize";

type Ctx = { params: Promise<{ id: string }> };
const STATUSES = ["Unread", "In Review", "Resolved"];

export const PATCH = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const status = str((await readJson(req)).status, 20);
  if (!STATUSES.includes(status)) throw new HttpError(400, "Invalid status.");
  const db = await getDb();
  const doc = await db
    .collection("tickets")
    .findOneAndUpdate({ id }, { $set: { status, updatedAt: new Date() } }, { returnDocument: "after" });
  if (!doc) throw new HttpError(404, "Ticket not found.");
  return Response.json({ ticket: toTicket(doc) });
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const db = await getDb();
  const res = await db.collection("tickets").deleteOne({ id });
  if (res.deletedCount === 0) throw new HttpError(404, "Ticket not found.");
  return Response.json({ ok: true });
});
