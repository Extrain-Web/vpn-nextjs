import { route, readJson, forbidden } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { getSettings } from "@/lib/server/settings";
import { demoTopup } from "@/lib/server/users";

/** Testing helper: only works while "Demo top-up button" is enabled in Website Settings. */
export const POST = route(async (req) => {
  const user = await requireUser();
  if (!(await getSettings()).demoTopupEnabled) throw forbidden("Demo top-up is disabled on this store.");
  const body = await readJson(req);
  return { balanceNGN: await demoTopup(user, body.amountNGN) };
});
