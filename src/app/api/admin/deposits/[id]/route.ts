import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route, str } from "@/lib/server/http";
import { toDeposit } from "@/lib/server/serialize";

type Ctx = { params: Promise<{ id: string }> };

// Approve (credits the customer's wallet) or reject a pending deposit.
export const POST = route<Ctx>(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const action = str((await readJson(req)).action, 20);
  if (action !== "approve" && action !== "reject") throw new HttpError(400, "Unknown action.");

  const db = await getDb();
  const deposit = await db.collection("deposits").findOneAndUpdate(
    { id, status: "Pending" },
    { $set: { status: action === "approve" ? "Approved" : "Rejected", reviewedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!deposit) throw new HttpError(409, "This deposit was already reviewed.");

  if (action === "approve") {
    await db.collection("users").updateOne({ _id: deposit.userId }, { $inc: { walletNGN: deposit.amountNGN } });
  }
  return Response.json({ deposit: toDeposit(deposit) });
});
