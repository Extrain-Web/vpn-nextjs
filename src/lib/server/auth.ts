import "server-only";
import { cookies } from "next/headers";
import { col, NO_ID, nowIso } from "./db";
import { randomToken, sha256 } from "./password";
import { forbidden, unauthorized } from "./http";
import type { SessionUser, UserRole, UserStatus } from "@/lib/types";

export const SESSION_COOKIE = "nexvpn_session";
const LONG_SESSION_DAYS = 30;
const SHORT_SESSION_HOURS = 24;

export interface UserRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  balance_ngn: number;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

interface SessionRow {
  id: string;
  user_id: number;
  expires_at: string;
  created_at: string;
  user_agent: string;
}

export function toSessionUser(u: UserRow): SessionUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    balanceNGN: u.balance_ngn,
    createdAt: u.created_at,
  };
}

/**
 * Secure cookies are only stored by browsers over HTTPS. Use them when the request came in
 * over HTTPS (directly or via a TLS-terminating proxy). Override with COOKIE_SECURE=true|false.
 */
export function shouldUseSecureCookies(req: { nextUrl: URL; headers: Headers }): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  const forwarded = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return forwarded === "https" || req.nextUrl.protocol === "https:";
}

export async function createSession(userId: number, remember: boolean, userAgent = "", secure = false) {
  const token = randomToken(32);
  const ms = remember ? LONG_SESSION_DAYS * 86_400_000 : SHORT_SESSION_HOURS * 3_600_000;
  const expires = new Date(Date.now() + ms);
  const sessions = await col<SessionRow>("sessions");
  await sessions.insertOne({
    id: sha256(token),
    user_id: userId,
    expires_at: expires.toISOString(),
    created_at: nowIso(),
    user_agent: userAgent.slice(0, 300),
  });
  await (await col<UserRow>("users")).updateOne({ id: userId }, { $set: { last_login_at: nowIso() } });
  // Opportunistic cleanup of expired sessions
  await sessions.deleteMany({ expires_at: { $lt: nowIso() } });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    ...(remember ? { expires } : {}),
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await (await col<SessionRow>("sessions")).deleteOne({ id: sha256(token) });
  store.delete(SESSION_COOKIE);
}

/** Reads the session cookie and returns the signed-in user row (or null). */
export async function getCurrentUserRow(): Promise<UserRow | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sessions = await col<SessionRow>("sessions");
  const session = await sessions.findOne({ id: sha256(token) }, NO_ID);
  if (!session) return null;
  const user = await (await col<UserRow>("users")).findOne({ id: session.user_id }, NO_ID);
  if (!user) return null;
  if (session.expires_at < nowIso() || user.status !== "active") {
    await sessions.deleteOne({ id: sha256(token) });
    return null;
  }
  return user;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const row = await getCurrentUserRow();
  return row ? toSessionUser(row) : null;
}

export async function requireUser(): Promise<UserRow> {
  const row = await getCurrentUserRow();
  if (!row) throw unauthorized();
  return row;
}

export async function requireAdmin(): Promise<UserRow> {
  const row = await requireUser();
  if (row.role !== "admin") throw forbidden("Administrator access required.");
  return row;
}

export async function revokeUserSessions(userId: number, exceptToken?: string) {
  const sessions = await col<SessionRow>("sessions");
  if (exceptToken) {
    await sessions.deleteMany({ user_id: userId, id: { $ne: sha256(exceptToken) } });
  } else {
    await sessions.deleteMany({ user_id: userId });
  }
}

export async function currentSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
