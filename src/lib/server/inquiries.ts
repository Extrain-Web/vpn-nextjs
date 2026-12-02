import "server-only";
import { all, one, run, nowIso } from "./db";
import { email, notFound, oneOf, str } from "./http";
import { randomDigits } from "./password";
import type { UserRow } from "./auth";
import type { Inquiry, InquirySource, InquiryStatus } from "@/lib/types";

interface InquiryRow {
  id: string;
  user_id: number | null;
  source: InquirySource;
  name: string;
  email: string;
  handle: string;
  order_id: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  admin_reply: string;
  replied_at: string | null;
  created_at: string;
}

function toInquiry(r: InquiryRow): Inquiry {
  return {
    id: r.id,
    userId: r.user_id,
    source: r.source,
    name: r.name,
    email: r.email,
    handle: r.handle,
    orderId: r.order_id,
    subject: r.subject,
    message: r.message,
    status: r.status,
    adminReply: r.admin_reply,
    repliedAt: r.replied_at,
    createdAt: r.created_at,
  };
}

function newId(prefix: "QRY" | "TKT") {
  for (let i = 0; i < 10; i++) {
    const id = `${prefix}-${randomDigits(5)}`;
    if (!one("SELECT id FROM inquiries WHERE id = ?", id)) return id;
  }
  throw new Error("Could not allocate inquiry id");
}

function insert(i: Omit<Inquiry, "status" | "adminReply" | "repliedAt" | "createdAt">) {
  const now = nowIso();
  run(
    `INSERT INTO inquiries (id, user_id, source, name, email, handle, order_id, subject, message, status, admin_reply, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Unread', '', ?, ?)`,
    i.id,
    i.userId,
    i.source,
    i.name,
    i.email,
    i.handle,
    i.orderId,
    i.subject,
    i.message,
    now,
    now
  );
  return getInquiry(i.id);
}

export function getInquiry(id: string): Inquiry {
  const row = one<InquiryRow>("SELECT * FROM inquiries WHERE id = ?", id);
  if (!row) throw notFound("Inquiry not found.");
  return toInquiry(row);
}

/** Public contact form (works for guests and signed-in customers). */
export function createContactInquiry(input: Record<string, unknown>, user: UserRow | null): Inquiry {
  return insert({
    id: newId("QRY"),
    userId: user?.id ?? null,
    source: "contact",
    name: str(input.name, "Your name", { max: 80 }),
    email: email(input.email),
    handle: str(input.handle, "Telegram / WhatsApp handle", { max: 80, optional: true }),
    orderId: str(input.orderId, "Order ID", { max: 40, optional: true }).replace(/^#/, ""),
    subject: str(input.subject, "Subject", { max: 150 }),
    message: str(input.message, "Message", { min: 5, max: 4000 }),
  });
}

/** Warranty / support ticket from the customer dashboard. */
export function createSupportTicket(input: Record<string, unknown>, user: UserRow): Inquiry {
  const orderId = str(input.orderId, "Order ID", { max: 40, optional: true });
  if (orderId) {
    const owns = one("SELECT id FROM orders WHERE id = ? AND user_id = ?", orderId, user.id);
    if (!owns) throw notFound("That order does not belong to your account.");
  }
  const issue = str(input.issueType, "Issue category", { max: 80 });
  return insert({
    id: newId("TKT"),
    userId: user.id,
    source: "support",
    name: user.name,
    email: input.email ? email(input.email, "Contact email") : user.email,
    handle: str(input.phone, "WhatsApp phone / contact", { max: 80, optional: true }) || user.phone,
    orderId,
    subject: `Warranty Claim [${orderId || "General"}]: ${issue}`,
    message: str(input.message, "Problem description", { min: 5, max: 4000 }),
  });
}

export function listUserTickets(userId: number): Inquiry[] {
  return all<InquiryRow>("SELECT * FROM inquiries WHERE user_id = ? ORDER BY created_at DESC", userId).map(toInquiry);
}

export function listAllInquiries(limit?: number): Inquiry[] {
  return all<InquiryRow>(
    `SELECT * FROM inquiries ORDER BY CASE status WHEN 'Unread' THEN 0 WHEN 'In Review' THEN 1 ELSE 2 END, created_at DESC ${
      limit ? "LIMIT ?" : ""
    }`,
    ...(limit ? [limit] : [])
  ).map(toInquiry);
}

export function updateInquiry(id: string, input: Record<string, unknown>): Inquiry {
  const current = getInquiry(id);
  const status =
    input.status !== undefined
      ? oneOf(input.status, "Status", ["Unread", "In Review", "Resolved"] as const)
      : current.status;
  const reply = input.reply !== undefined ? str(input.reply, "Reply", { max: 4000, optional: true }) : current.adminReply;
  const repliedAt = input.reply !== undefined && reply ? nowIso() : current.repliedAt;
  run(
    "UPDATE inquiries SET status = ?, admin_reply = ?, replied_at = ?, updated_at = ? WHERE id = ?",
    // Replying to an unread ticket moves it into review automatically
    input.reply !== undefined && reply && status === "Unread" ? "In Review" : status,
    reply,
    repliedAt,
    nowIso(),
    id
  );
  return getInquiry(id);
}

export function deleteInquiry(id: string) {
  getInquiry(id);
  run("DELETE FROM inquiries WHERE id = ?", id);
}
