import "server-only";
import { col, isDuplicateKey, nextId, NO_ID, nowIso } from "./db";
import { badRequest, conflict, email as emailField, forbidden, notFound, num, oneOf, str, unauthorized } from "./http";
import { hashPassword, verifyPassword } from "./password";
import { changeBalance } from "./wallet";
import { revokeUserSessions, toSessionUser, type UserRow } from "./auth";
import type { AdminUserRow, SessionUser } from "@/lib/types";

function password(value: unknown, field = "Password"): string {
  const p = str(value, field, { min: 6, max: 128, trim: false });
  if (p.length < 6) throw badRequest(`${field} must be at least 6 characters.`);
  return p;
}

const users = () => col<UserRow>("users");

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  return (await users()).findOne({ email: email.trim().toLowerCase() }, NO_ID);
}

export async function getUserRow(id: number): Promise<UserRow> {
  const u = await (await users()).findOne({ id }, NO_ID);
  if (!u) throw notFound("User not found.");
  return u;
}

export async function registerUser(input: Record<string, unknown>): Promise<UserRow> {
  const name = str(input.name, "Full name", { min: 2, max: 80 });
  const email = emailField(input.email);
  const phone = str(input.handle ?? input.phone, "Telegram / WhatsApp", { max: 80 });
  const pass = password(input.password);
  if (input.confirmPassword !== undefined && input.confirmPassword !== pass) {
    throw badRequest("Passwords do not match. Please verify.");
  }
  const taken = "An account with this email already exists. Please sign in instead.";
  if (await findUserByEmail(email)) throw conflict(taken);
  const now = nowIso();
  const id = await nextId("users");
  try {
    await (await users()).insertOne({
      id,
      name,
      email,
      phone,
      password_hash: hashPassword(pass),
      role: "customer",
      status: "active",
      balance_ngn: 0,
      created_at: now,
      updated_at: now,
      last_login_at: null,
    });
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict(taken);
    throw err;
  }
  return getUserRow(id);
}

export async function authenticate(emailIn: unknown, passwordIn: unknown): Promise<UserRow> {
  const email = emailField(emailIn);
  const pass = str(passwordIn, "Password", { max: 128, trim: false });
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(pass, user.password_hash)) {
    throw unauthorized("Incorrect email or password.");
  }
  if (user.status !== "active") throw forbidden("This account has been suspended. Please contact support.");
  return user;
}

export async function updateProfile(user: UserRow, input: Record<string, unknown>): Promise<SessionUser> {
  const name = str(input.name, "Full name", { min: 2, max: 80 });
  const phone = str(input.phone, "Telegram / WhatsApp", { max: 80, optional: true });
  const email = emailField(input.email);
  const taken = "Another account already uses this email address.";
  if (email !== user.email.toLowerCase()) {
    if (await (await users()).findOne({ email, id: { $ne: user.id } })) throw conflict(taken);
  }
  try {
    await (await users()).updateOne({ id: user.id }, { $set: { name, phone, email, updated_at: nowIso() } });
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict(taken);
    throw err;
  }
  return toSessionUser(await getUserRow(user.id));
}

export async function changePassword(user: UserRow, input: Record<string, unknown>, keepToken?: string) {
  const current = str(input.currentPassword, "Current password", { max: 128, trim: false });
  if (!verifyPassword(current, user.password_hash)) throw badRequest("Your current password is incorrect.");
  const next = password(input.newPassword, "New password");
  if (input.confirmPassword !== undefined && input.confirmPassword !== next) {
    throw badRequest("New passwords do not match.");
  }
  await (await users()).updateOne({ id: user.id }, { $set: { password_hash: hashPassword(next), updated_at: nowIso() } });
  await revokeUserSessions(user.id, keepToken);
}

// ---------- admin: customer management ----------

export async function listUsers(): Promise<AdminUserRow[]> {
  const rows = await (await users()).find({}, NO_ID).sort({ created_at: -1 }).toArray();
  const stats = await (await col("orders"))
    .aggregate<{ _id: number; count: number; spent: number }>([
      { $match: { user_id: { $ne: null } } },
      {
        $group: {
          _id: "$user_id",
          count: { $sum: 1 },
          spent: { $sum: { $cond: [{ $ne: ["$status", "Refunded"] }, "$total_ngn", 0] } },
        },
      },
    ])
    .toArray();
  const byUser = new Map(stats.map((s) => [s._id, s]));
  return rows.map((r) => ({
    ...toSessionUser(r),
    status: r.status,
    ordersCount: Number(byUser.get(r.id)?.count ?? 0),
    totalSpentNGN: Number(byUser.get(r.id)?.spent ?? 0),
    lastLoginAt: r.last_login_at,
  }));
}

async function findListedUser(id: number): Promise<AdminUserRow> {
  return (await listUsers()).find((u) => u.id === id)!;
}

export async function adminUpdateUser(admin: UserRow, id: number, input: Record<string, unknown>) {
  const target = await getUserRow(id);
  const isSelf = target.id === admin.id;

  // Validate everything first so a bad field changes nothing.
  const set: Partial<UserRow> = {};
  let revoke = false;
  if (input.role !== undefined) {
    const role = oneOf(input.role, "Role", ["customer", "admin"] as const);
    if (isSelf && role !== "admin") throw badRequest("You cannot remove your own admin access.");
    set.role = role;
  }
  if (input.status !== undefined) {
    const status = oneOf(input.status, "Status", ["active", "banned"] as const);
    if (isSelf && status !== "active") throw badRequest("You cannot suspend your own account.");
    set.status = status;
    if (status === "banned") revoke = true;
  }
  if (input.newPassword !== undefined) {
    set.password_hash = hashPassword(password(input.newPassword, "New password"));
    if (!isSelf) revoke = true;
  }
  if (input.name !== undefined) set.name = str(input.name, "Name", { min: 2, max: 80 });
  if (input.phone !== undefined) set.phone = str(input.phone, "Phone", { max: 80, optional: true });

  if (Object.keys(set).length) {
    await (await users()).updateOne({ id }, { $set: { ...set, updated_at: nowIso() } });
  }
  if (revoke) await revokeUserSessions(id);
  return findListedUser(id);
}

export async function adminAdjustBalance(id: number, input: Record<string, unknown>) {
  await getUserRow(id);
  const amount = Math.round(num(input.amountNGN, "Amount", { min: -100_000_000, max: 100_000_000 }));
  if (amount === 0) throw badRequest("Amount cannot be zero.");
  const note = str(input.note, "Note", { max: 200, optional: true }) || (amount > 0 ? "Manual credit by admin" : "Manual debit by admin");
  await changeBalance(id, amount, "adjustment", "", note);
  return findListedUser(id);
}

export async function demoTopup(user: UserRow, amountIn: unknown) {
  const amount = Math.round(num(amountIn ?? 10000, "Amount", { min: 1, max: 100_000 }));
  return changeBalance(user.id, amount, "demo", "", "Demo balance (testing mode)");
}
