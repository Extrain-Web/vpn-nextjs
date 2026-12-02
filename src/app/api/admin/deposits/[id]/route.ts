import { route, readJson, oneOf } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { reviewDeposit } from "@/lib/server/deposits";

/** { action: "approve" | "reject", note?: string } */
export const POST = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  const action = oneOf(body.action, "Action", ["approve", "reject"] as const);
  return { deposit: reviewDeposit(id, action, body.note) };
});
