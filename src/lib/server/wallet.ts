import "server-only";
import { one, run, nowIso } from "./db";
import { badRequest, notFound } from "./http";

export type LedgerType = "deposit" | "purchase" | "refund" | "adjustment" | "demo";

/**
 * Adds (or subtracts) money from a user's wallet and records it in the ledger.
 * Must be called inside a transaction. Returns the new balance.
 */
export function changeBalance(
  userId: number,
  amountNGN: number,
  type: LedgerType,
  reference = "",
  note = ""
): number {
  const user = one<{ balance_ngn: number }>("SELECT balance_ngn FROM users WHERE id = ?", userId);
  if (!user) throw notFound("Customer account not found.");
  const next = user.balance_ngn + Math.round(amountNGN);
  if (next < 0) throw badRequest("This change would make the wallet balance negative.");
  run("UPDATE users SET balance_ngn = ?, updated_at = ? WHERE id = ?", next, nowIso(), userId);
  run(
    `INSERT INTO wallet_transactions (user_id, type, amount_ngn, balance_after, reference, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    userId,
    type,
    Math.round(amountNGN),
    next,
    reference,
    note.slice(0, 300),
    nowIso()
  );
  return next;
}
