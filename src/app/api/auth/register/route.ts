import { route, readJson, rateLimit, clientIp } from "@/lib/server/http";
import { registerUser } from "@/lib/server/users";
import { createSession, shouldUseSecureCookies, toSessionUser } from "@/lib/server/auth";

export const POST = route(async (req) => {
  rateLimit(`register:${clientIp(req)}`, 10, 60 * 60_000);
  const body = await readJson(req);
  const user = registerUser(body);
  await createSession(user.id, true, req.headers.get("user-agent") ?? "", shouldUseSecureCookies(req));
  return { user: toSessionUser(user) };
});
