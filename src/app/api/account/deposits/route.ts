import { route, readJson, rateLimit } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { listUserDeposits, submitDeposit } from "@/lib/server/deposits";

export const GET = route(async () => {
  const user = await requireUser();
  return { deposits: await listUserDeposits(user.id) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`deposit:${user.id}`, 10, 60 * 60_000);
  const body = await readJson(req);
  return { deposit: await submitDeposit(user, body) };
});
