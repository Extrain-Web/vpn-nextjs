import "server-only";
import { col, NO_ID, nowIso } from "./db";
import { badRequest, conflict, notFound, num, oneOf, str } from "./http";
import { randomDigits } from "./password";
import { changeBalance } from "./wallet";
import { getSettings } from "./settings";
import type { UserRow } from "./auth";
import type { Deposit, DepositMethod, DepositStatus } from "@/lib/types";

export const DEPOSIT_METHODS: DepositMethod[] = ["USDT (TRC-20)", "Bitcoin (BTC)", "Binance Pay", "Direct Bank Transfer"];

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

const deposits = () => col<DepositRow>("deposits");

function toDeposit(r: DepositRow): Deposit {
  return {
    id: r.id,
    userId: r.user_id ?? null,
    customerEmail: r.customer_email,
    method: r.method,
    amountNGN: r.amount_ngn,
    amountUSD: r.amount_usd,
    txHash: r.tx_hash,
    status: r.status,
    adminNote: r.admin_note,
    createdAt: r.created_at,
    reviewedAt: r.reviewed_at ?? null,
  };
}

export async function listUserDeposits(userId: number): Promise<Deposit[]> {
  const rows = await (await deposits()).find({ user_id: userId }, NO_ID).sort({ created_at: -1 }).toArray();
  return rows.map(toDeposit);
}

export async function listAllDeposits(): Promise<Deposit[]> {
  // Pending first, then newest first
  const rows = await (await deposits())
    .aggregate<DepositRow>([
      { $addFields: { _rank: { $cond: [{ $eq: ["$status", "Pending"] }, 0, 1] } } },
      { $sort: { _rank: 1, created_at: -1 } },
      { $project: { _id: 0, _rank: 0 } },
    ])
    .toArray();
  return rows.map(toDeposit);
}

export async function submitDeposit(user: UserRow, input: Record<string, unknown>): Promise<Deposit> {
  const settings = await getSettings();
  const method = oneOf(input.method, "Payment method", DEPOSIT_METHODS);
  const amountNGN = Math.round(num(input.amountNGN, "Deposit amount", { min: 1, max: 100_000_000 }));
  if (amountNGN < settings.minDepositNGN) {
    throw badRequest(`The minimum deposit is ₦${settings.minDepositNGN.toLocaleString()}.`);
  }
  const txHash = str(input.txHash, "Transaction hash / reference", { min: 4, max: 200 });
  const d = await deposits();
  const dup = await d.findOne({ tx_hash: txHash, status: { $ne: "Rejected" } }, { projection: { _id: 1 } });
  if (dup) throw conflict("This transaction hash / reference has already been submitted.");
  const pending = await d.countDocuments({ user_id: user.id, status: "Pending" });
  if (pending >= 5) throw conflict("You already have 5 deposits awaiting review. Please wait for approval.");

  let id = "";
  for (let i = 0; i < 10 && !id; i++) {
    const candidate = `DEP-${randomDigits(5)}`;
    if (!(await d.findOne({ id: candidate }, { projection: { _id: 1 } }))) id = candidate;
  }
  const amountUSD = Math.round((amountNGN / settings.usdExchangeRate) * 100) / 100;
  await d.insertOne({
    id,
    user_id: user.id,
    customer_email: user.email,
    method,
    amount_ngn: amountNGN,
    amount_usd: amountUSD,
    tx_hash: txHash,
    status: "Pending",
    admin_note: "",
    created_at: nowIso(),
    reviewed_at: null,
  });
  return getDeposit(id);
}

export async function getDeposit(id: string): Promise<Deposit> {
  const row = await (await deposits()).findOne({ id }, NO_ID);
  if (!row) throw notFound("Deposit not found.");
  return toDeposit(row);
}

export async function reviewDeposit(id: string, action: "approve" | "reject", noteIn?: unknown): Promise<Deposit> {
  const note = str(noteIn, "Note", { max: 300, optional: true });
  const d = await deposits();
  const dep = await d.findOne({ id }, NO_ID);
  if (!dep) throw notFound("Deposit not found.");
  if (dep.status !== "Pending") throw conflict(`This deposit was already ${dep.status.toLowerCase()}.`);
  if (action === "approve" && !dep.user_id) throw conflict("The customer account for this deposit no longer exists.");

  // Claim the review atomically so a deposit can never be approved twice.
  const status: DepositStatus = action === "approve" ? "Approved" : "Rejected";
  const claimed = await d.findOneAndUpdate(
    { id, status: "Pending" },
    { $set: { status, admin_note: note, reviewed_at: nowIso() } }
  );
  if (!claimed) {
    const now = await d.findOne({ id }, NO_ID);
    throw conflict(`This deposit was already ${(now?.status ?? "reviewed").toLowerCase()}.`);
  }
  if (action === "approve") {
    try {
      await changeBalance(dep.user_id!, dep.amount_ngn, "deposit", dep.id, `${dep.method} deposit approved`);
    } catch (err) {
      await d.updateOne({ id }, { $set: { status: "Pending", admin_note: dep.admin_note, reviewed_at: dep.reviewed_at ?? null } });
      throw err;
    }
  }
  return getDeposit(id);
}
