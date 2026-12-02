import { route, readJson, rateLimit, clientIp, bool } from "@/lib/server/http";
import { authenticate } from "@/lib/server/users";
import { createSession, shouldUseSecureCookies, toSessionUser } from "@/lib/server/auth";

export const POST = route(async (req) => {
  const body = await readJson(req);
  const ip = clientIp(req);
  rateLimit(`login:${ip}`, 20, 15 * 60_000);
  rateLimit(`login:${ip}:${String(body.email ?? "").toLowerCase()}`, 8, 15 * 60_000);
  const user = authenticate(body.email, body.password);
  await createSession(
    user.id,
    body.remember === undefined ? true : bool(body.remember),
    req.headers.get("user-agent") ?? "",
    shouldUseSecureCookies(req)
  );
  return { user: toSessionUser(user) };
});
