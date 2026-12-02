import "server-only";
import { all, one, run, nowIso, tx } from "./db";
import { badRequest, conflict, notFound, num, oneOf, str } from "./http";
import { randomDigits } from "./password";
import { changeBalance } from "./wallet";
import { getSettings } from "./settings";
import type { UserRow } from "./auth";
import type { Deposit, DepositMethod, DepositStatus } from "@/lib/types";

export const DEPOSIT_METHODS: DepositMethod[] = ["USDT (TRC-20)", "Bitcoin (BTC)", "Direct Bank Transfer"];

interface DepositRow {
  id: string;
  user_id: number | null;
  customer_email: string;
  method: DepositMethod;
  amount_ngn: number;
  amount_usd: number;
  tx_hash: string;
  status: DepositStatus;
  admin_note: string;
  created_at: string;
  reviewed_at: string | null;
}

function toDeposit(r: DepositRow): Deposit {
  return {
    id: r.id,
    userId: r.user_id,
    customerEmail: r.customer_email,
    method: r.method,
    amountNGN: r.amount_ngn,
    amountUSD: r.amount_usd,
    txHash: r.tx_hash,
    status: r.status,
    adminNote: r.admin_note,
    createdAt: r.created_at,
    reviewedAt: r.reviewed_at,
  };
}

export function listUserDeposits(userId: number): Deposit[] {
  return all<DepositRow>("SELECT * FROM deposits WHERE user_id = ? ORDER BY created_at DESC", userId).map(toDeposit);
}

export function listAllDeposits(): Deposit[] {
  return all<DepositRow>("SELECT * FROM deposits ORDER BY CASE status WHEN 'Pending' THEN 0 ELSE 1 END, created_at DESC").map(
    toDeposit
  );
}

export function submitDeposit(user: UserRow, input: Record<string, unknown>): Deposit {
  const settings = getSettings();
  const method = oneOf(input.method, "Payment method", DEPOSIT_METHODS);
  const amountNGN = Math.round(num(input.amountNGN, "Deposit amount", { min: 1, max: 100_000_000 }));
  if (amountNGN < settings.minDepositNGN) {
    throw badRequest(`The minimum deposit is ₦${settings.minDepositNGN.toLocaleString()}.`);
  }
  const txHash = str(input.txHash, "Transaction hash / reference", { min: 4, max: 200 });
  const dup = one("SELECT id FROM deposits WHERE tx_hash = ? AND status <> 'Rejected'", txHash);
  if (dup) throw conflict("This transaction hash / reference has already been submitted.");
  const pending = one<{ c: number }>("SELECT COUNT(*) AS c FROM deposits WHERE user_id = ? AND status = 'Pending'", user.id);
  if ((pending?.c ?? 0) >= 5) throw conflict("You already have 5 deposits awaiting review. Please wait for approval.");

  let id = "";
  for (let i = 0; i < 10 && !id; i++) {
    const candidate = `DEP-${randomDigits(5)}`;
    if (!one("SELECT id FROM deposits WHERE id = ?", candidate)) id = candidate;
  }
  const amountUSD = Math.round((amountNGN / settings.usdExchangeRate) * 100) / 100;
  run(
    `INSERT INTO deposits (id, user_id, customer_email, method, amount_ngn, amount_usd, tx_hash, status, admin_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', '', ?)`,
    id,
    user.id,
    user.email,
    method,
    amountNGN,
    amountUSD,
    txHash,
    nowIso()
  );
  return getDeposit(id);
}

export function getDeposit(id: string): Deposit {
  const row = one<DepositRow>("SELECT * FROM deposits WHERE id = ?", id);
  if (!row) throw notFound("Deposit not found.");
  return toDeposit(row);
}

export function reviewDeposit(id: string, action: "approve" | "reject", noteIn?: unknown): Deposit {
  const note = str(noteIn, "Note", { max: 300, optional: true });
  return tx(() => {
    const dep = one<DepositRow>("SELECT * FROM deposits WHERE id = ?", id);
    if (!dep) throw notFound("Deposit not found.");
    if (dep.status !== "Pending") throw conflict(`This deposit was already ${dep.status.toLowerCase()}.`);
    if (action === "approve") {
      if (!dep.user_id) throw conflict("The customer account for this deposit no longer exists.");
      changeBalance(dep.user_id, dep.amount_ngn, "deposit", dep.id, `${dep.method} deposit approved`);
    }
    run(
      "UPDATE deposits SET status = ?, admin_note = ?, reviewed_at = ? WHERE id = ?",
      action === "approve" ? "Approved" : "Rejected",
      note,
      nowIso(),
      id
    );
    return getDeposit(id);
  });
}
