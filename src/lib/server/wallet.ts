import "server-only";
import { col, nextId, nowIso } from "./db";
import { badRequest, notFound } from "./http";
import type { UserRow } from "./auth";

export type LedgerType = "deposit" | "purchase" | "refund" | "adjustment" | "demo";

/**
 * Adds (or subtracts) money from a user's wallet and records it in the ledger.
 * The balance change is a single atomic update, so the wallet can never go negative
 * even with parallel requests. Returns the new balance.
 */
export async function changeBalance(
  userId: number,
  amountNGN: number,
  type: LedgerType,
  reference = "",
  note = ""
): Promise<number> {
  const amount = Math.round(amountNGN);
  const users = await col<UserRow>("users");
  const filter = amount < 0 ? { id: userId, balance_ngn: { $gte: -amount } } : { id: userId };
  const updated = await users.findOneAndUpdate(
    filter,
    { $inc: { balance_ngn: amount }, $set: { updated_at: nowIso() } },
    { returnDocument: "after", projection: { balance_ngn: 1 } }
  );
  if (!updated) {
    if (!(await users.findOne({ id: userId }, { projection: { _id: 1 } }))) throw notFound("Customer account not found.");
    throw badRequest("This change would make the wallet balance negative.");
  }
  const next = updated.balance_ngn;
  await (await col("wallet_transactions")).insertOne({
    id: await nextId("wallet_transactions"),
    user_id: userId,
    type,
    amount_ngn: amount,
    balance_after: next,
    reference,
    note: note.slice(0, 300),
    created_at: nowIso(),
  });
  return next;
}
