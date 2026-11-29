import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { ObjectId, type WithId } from "mongodb";
import { getDb } from "./db";
import { HttpError } from "./http";
import type { PublicUser, UserRole } from "@/types/store";

export const SESSION_COOKIE = "vpn_session";
const SESSION_DAYS = 30;

export interface UserDoc {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  walletNGN: number;
  passwordHash: string;
  createdAt: Date;
}

interface SessionDoc {
  token: string;
  userId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
}

export function toPublicUser(u: WithId<UserDoc>): PublicUser {
  return {
    id: u._id.toHexString(),
    name: u.name,
    email: u.email,
    phone: u.phone || "",
    role: u.role,
    walletNGN: u.walletNGN || 0,
    createdAt: u.createdAt?.toISOString?.() ?? "",
  };
}

export async function createSession(userId: ObjectId) {
  const db = await getDb();
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.collection<SessionDoc>("sessions").insertOne({ token, userId, createdAt: now, expiresAt });
  const store = await cookies();
  // Secure cookie whenever the visitor is on HTTPS (Coolify's proxy sets x-forwarded-proto).
  const h = await headers();
  const proto = (h.get("x-forwarded-proto") || "").split(",")[0].trim();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: proto === "https",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.collection<SessionDoc>("sessions").deleteOne({ token });
  }
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<WithId<UserDoc> | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const session = await db.collection<SessionDoc>("sessions").findOne({ token });
  if (!session || session.expiresAt < new Date()) return null;
  return db.collection<UserDoc>("users").findOne({ _id: session.userId });
}

export async function requireUser(): Promise<WithId<UserDoc>> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please log in to continue.");
  return user;
}

export async function requireAdmin(): Promise<WithId<UserDoc>> {
  const user = await requireUser();
  if (user.role !== "admin") throw new HttpError(403, "Admin access required.");
  return user;
}
