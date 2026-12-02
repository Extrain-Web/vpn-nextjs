import "server-only";
import { col, NO_ID, nowIso } from "./db";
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
  updated_at: string;
}

const inquiries = () => col<InquiryRow>("inquiries");

function toInquiry(r: InquiryRow): Inquiry {
  return {
    id: r.id,
    userId: r.user_id ?? null,
    source: r.source,
    name: r.name,
    email: r.email,
    handle: r.handle,
    orderId: r.order_id,
    subject: r.subject,
    message: r.message,
    status: r.status,
    adminReply: r.admin_reply,
    repliedAt: r.replied_at ?? null,
    createdAt: r.created_at,
  };
}

async function newId(prefix: "QRY" | "TKT") {
  const c = await inquiries();
  for (let i = 0; i < 10; i++) {
    const id = `${prefix}-${randomDigits(5)}`;
    if (!(await c.findOne({ id }, { projection: { _id: 1 } }))) return id;
  }
  throw new Error("Could not allocate inquiry id");
}

async function insert(i: Omit<Inquiry, "status" | "adminReply" | "repliedAt" | "createdAt">) {
  const now = nowIso();
  await (await inquiries()).insertOne({
    id: i.id,
    user_id: i.userId,
    source: i.source,
    name: i.name,
    email: i.email,
    handle: i.handle,
    order_id: i.orderId,
    subject: i.subject,
    message: i.message,
    status: "Unread",
    admin_reply: "",
    replied_at: null,
    created_at: now,
    updated_at: now,
  });
  return getInquiry(i.id);
}

export async function getInquiry(id: string): Promise<Inquiry> {
  const row = await (await inquiries()).findOne({ id }, NO_ID);
  if (!row) throw notFound("Inquiry not found.");
  return toInquiry(row);
}

/** Public contact form (works for guests and signed-in customers). */
export async function createContactInquiry(input: Record<string, unknown>, user: UserRow | null): Promise<Inquiry> {
  const data = {
    userId: user?.id ?? null,
    source: "contact" as const,
    name: str(input.name, "Your name", { max: 80 }),
    email: email(input.email),
    handle: str(input.handle, "Telegram / WhatsApp handle", { max: 80, optional: true }),
    orderId: str(input.orderId, "Order ID", { max: 40, optional: true }).replace(/^#/, ""),
    subject: str(input.subject, "Subject", { max: 150 }),
    message: str(input.message, "Message", { min: 5, max: 4000 }),
  };
  return insert({ id: await newId("QRY"), ...data });
}

/** Warranty / support ticket from the customer dashboard. */
export async function createSupportTicket(input: Record<string, unknown>, user: UserRow): Promise<Inquiry> {
  const orderId = str(input.orderId, "Order ID", { max: 40, optional: true });
  if (orderId) {
    const owns = await (await col("orders")).findOne({ id: orderId, user_id: user.id }, { projection: { _id: 1 } });
    if (!owns) throw notFound("That order does not belong to your account.");
  }
  const issue = str(input.issueType, "Issue category", { max: 80 });
  const data = {
    userId: user.id,
    source: "support" as const,
    name: user.name,
    email: input.email ? email(input.email, "Contact email") : user.email,
    handle: str(input.phone, "WhatsApp phone / contact", { max: 80, optional: true }) || user.phone,
    orderId,
    subject: `Warranty Claim [${orderId || "General"}]: ${issue}`,
    message: str(input.message, "Problem description", { min: 5, max: 4000 }),
  };
  return insert({ id: await newId("TKT"), ...data });
}

export async function listUserTickets(userId: number): Promise<Inquiry[]> {
  const rows = await (await inquiries()).find({ user_id: userId }, NO_ID).sort({ created_at: -1 }).toArray();
  return rows.map(toInquiry);
}

export async function listAllInquiries(limit?: number): Promise<Inquiry[]> {
  // Unread first, then In Review, then Resolved; newest first inside each group
  const rows = await (await inquiries())
    .aggregate<InquiryRow>([
      {
        $addFields: {
          _rank: {
            $switch: {
              branches: [
                { case: { $eq: ["$status", "Unread"] }, then: 0 },
                { case: { $eq: ["$status", "In Review"] }, then: 1 },
              ],
              default: 2,
            },
          },
        },
      },
      { $sort: { _rank: 1, created_at: -1 } },
      ...(limit ? [{ $limit: limit }] : []),
      { $project: { _id: 0, _rank: 0 } },
    ])
    .toArray();
  return rows.map(toInquiry);
}

export async function updateInquiry(id: string, input: Record<string, unknown>): Promise<Inquiry> {
  const current = await getInquiry(id);
  const status =
    input.status !== undefined
      ? oneOf(input.status, "Status", ["Unread", "In Review", "Resolved"] as const)
      : current.status;
  const reply = input.reply !== undefined ? str(input.reply, "Reply", { max: 4000, optional: true }) : current.adminReply;
  const repliedAt = input.reply !== undefined && reply ? nowIso() : current.repliedAt;
  await (await inquiries()).updateOne(
    { id },
    {
      $set: {
        // Replying to an unread ticket moves it into review automatically
        status: input.reply !== undefined && reply && status === "Unread" ? "In Review" : status,
        admin_reply: reply,
        replied_at: repliedAt,
        updated_at: nowIso(),
      },
    }
  );
  return getInquiry(id);
}

export async function deleteInquiry(id: string) {
  await getInquiry(id);
  await (await inquiries()).deleteOne({ id });
}
