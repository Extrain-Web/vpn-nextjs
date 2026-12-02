import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { deleteInquiry, updateInquiry } from "@/lib/server/inquiries";

/** { status?: "Unread" | "In Review" | "Resolved", reply?: string } */
export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { inquiry: updateInquiry(id, body) };
});

export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  deleteInquiry(id);
  return { ok: true };
});
