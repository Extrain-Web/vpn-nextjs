import { route, readJson, rateLimit } from "@/lib/server/http";
import { currentSessionToken, requireUser } from "@/lib/server/auth";
import { changePassword } from "@/lib/server/users";

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`password:${user.id}`, 10, 15 * 60_000);
  const body = await readJson(req);
  changePassword(user, body, await currentSessionToken());
  return { ok: true };
});
