import "server-only";
import { all, one, run, nowIso, tx } from "./db";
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

export function findUserByEmail(email: string): UserRow | undefined {
  return one<UserRow>("SELECT * FROM users WHERE email = ?", email.trim().toLowerCase());
}

export function getUserRow(id: number): UserRow {
  const u = one<UserRow>("SELECT * FROM users WHERE id = ?", id);
  if (!u) throw notFound("User not found.");
  return u;
}

export function registerUser(input: Record<string, unknown>): UserRow {
  const name = str(input.name, "Full name", { min: 2, max: 80 });
  const email = emailField(input.email);
  const phone = str(input.handle ?? input.phone, "Telegram / WhatsApp", { max: 80 });
  const pass = password(input.password);
  if (input.confirmPassword !== undefined && input.confirmPassword !== pass) {
    throw badRequest("Passwords do not match. Please verify.");
  }
  if (findUserByEmail(email)) throw conflict("An account with this email already exists. Please sign in instead.");
  const now = nowIso();
  const res = run(
    `INSERT INTO users (name, email, phone, password_hash, role, status, balance_ngn, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'customer', 'active', 0, ?, ?)`,
    name,
    email,
    phone,
    hashPassword(pass),
    now,
    now
  );
  return getUserRow(Number(res.lastInsertRowid));
}

export function authenticate(emailIn: unknown, passwordIn: unknown): UserRow {
  const email = emailField(emailIn);
  const pass = str(passwordIn, "Password", { max: 128, trim: false });
  const user = findUserByEmail(email);
  if (!user || !verifyPassword(pass, user.password_hash)) {
    throw unauthorized("Incorrect email or password.");
  }
  if (user.status !== "active") throw forbidden("This account has been suspended. Please contact support.");
  return user;
}

export function updateProfile(user: UserRow, input: Record<string, unknown>): SessionUser {
  const name = str(input.name, "Full name", { min: 2, max: 80 });
  const phone = str(input.phone, "Telegram / WhatsApp", { max: 80, optional: true });
  const email = emailField(input.email);
  if (email !== user.email.toLowerCase()) {
    const taken = one("SELECT id FROM users WHERE email = ? AND id <> ?", email, user.id);
    if (taken) throw conflict("Another account already uses this email address.");
  }
  run("UPDATE users SET name = ?, phone = ?, email = ?, updated_at = ? WHERE id = ?", name, phone, email, nowIso(), user.id);
  return toSessionUser(getUserRow(user.id));
}

export function changePassword(user: UserRow, input: Record<string, unknown>, keepToken?: string) {
  const current = str(input.currentPassword, "Current password", { max: 128, trim: false });
  if (!verifyPassword(current, user.password_hash)) throw badRequest("Your current password is incorrect.");
  const next = password(input.newPassword, "New password");
  if (input.confirmPassword !== undefined && input.confirmPassword !== next) {
    throw badRequest("New passwords do not match.");
  }
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hashPassword(next), nowIso(), user.id);
  revokeUserSessions(user.id, keepToken);
}

// ---------- admin: customer management ----------

export function listUsers(): AdminUserRow[] {
  const rows = all<UserRow & { orders_count: number; total_spent: number | null }>(
    `SELECT u.*,
       (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders_count,
       (SELECT SUM(total_ngn) FROM orders o WHERE o.user_id = u.id AND o.status <> 'Refunded') AS total_spent
     FROM users u ORDER BY u.created_at DESC`
  );
  return rows.map((r) => ({
    ...toSessionUser(r),
    status: r.status,
    ordersCount: Number(r.orders_count ?? 0),
    totalSpentNGN: Number(r.total_spent ?? 0),
    lastLoginAt: r.last_login_at,
  }));
}

export function adminUpdateUser(admin: UserRow, id: number, input: Record<string, unknown>) {
  const target = getUserRow(id);
  const isSelf = target.id === admin.id;
  return tx(() => {
    if (input.role !== undefined) {
      const role = oneOf(input.role, "Role", ["customer", "admin"] as const);
      if (isSelf && role !== "admin") throw badRequest("You cannot remove your own admin access.");
      run("UPDATE users SET role = ?, updated_at = ? WHERE id = ?", role, nowIso(), id);
    }
    if (input.status !== undefined) {
      const status = oneOf(input.status, "Status", ["active", "banned"] as const);
      if (isSelf && status !== "active") throw badRequest("You cannot suspend your own account.");
      run("UPDATE users SET status = ?, updated_at = ? WHERE id = ?", status, nowIso(), id);
      if (status === "banned") revokeUserSessions(id);
    }
    if (input.newPassword !== undefined) {
      const p = password(input.newPassword, "New password");
      run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hashPassword(p), nowIso(), id);
      if (!isSelf) revokeUserSessions(id);
    }
    if (input.name !== undefined) {
      run("UPDATE users SET name = ?, updated_at = ? WHERE id = ?", str(input.name, "Name", { min: 2, max: 80 }), nowIso(), id);
    }
    if (input.phone !== undefined) {
      run("UPDATE users SET phone = ?, updated_at = ? WHERE id = ?", str(input.phone, "Phone", { max: 80, optional: true }), nowIso(), id);
    }
    return listUsers().find((u) => u.id === id)!;
  });
}

export function adminAdjustBalance(id: number, input: Record<string, unknown>) {
  getUserRow(id);
  const amount = Math.round(num(input.amountNGN, "Amount", { min: -100_000_000, max: 100_000_000 }));
  if (amount === 0) throw badRequest("Amount cannot be zero.");
  const note = str(input.note, "Note", { max: 200, optional: true }) || (amount > 0 ? "Manual credit by admin" : "Manual debit by admin");
  tx(() => changeBalance(id, amount, "adjustment", "", note));
  return listUsers().find((u) => u.id === id)!;
}

export function demoTopup(user: UserRow, amountIn: unknown) {
  const amount = Math.round(num(amountIn ?? 10000, "Amount", { min: 1, max: 100_000 }));
  return tx(() => changeBalance(user.id, amount, "demo", "", "Demo balance (testing mode)"));
}
