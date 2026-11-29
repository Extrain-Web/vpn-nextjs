import { getDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/content";
import { HttpError, nextId, num, readJson, route, str } from "@/lib/server/http";
import { toDeposit } from "@/lib/server/serialize";

const METHODS = ["USDT (TRC-20)", "Bitcoin (BTC)", "Direct Bank Transfer"];

// Customer submits proof of a wallet top-up; an admin approves it later.
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req);
  const method = str(body.method, 50);
  const amountNGN = Math.round(num(body.amountNGN) * 100) / 100;
  const txHash = str(body.txHash, 300);

  if (!METHODS.includes(method)) throw new HttpError(400, "Choose a valid payment method.");
  if (!(amountNGN >= 100 && amountNGN <= 100_000_000)) throw new HttpError(400, "Enter a valid amount (minimum ₦100).");
  if (!txHash) throw new HttpError(400, "Please enter your transaction hash or transfer reference.");

  const db = await getDb();
  const rate = Number((await getSettings()).usdExchangeRate) || 1550;
  const deposit = {
    id: await nextId(db, "DEP"),
    userId: user._id,
    customerEmail: user.email,
    method,
    amountNGN,
    amountUSD: Math.round((amountNGN / rate) * 100) / 100,
    txHash,
    status: "Pending",
    createdAt: new Date(),
  };
  const { insertedId } = await db.collection("deposits").insertOne(deposit);
  return Response.json({ deposit: toDeposit({ ...deposit, _id: insertedId }) });
});
