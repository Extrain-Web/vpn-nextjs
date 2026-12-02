import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { adminAdjustBalance } from "@/lib/server/users";

/** { amountNGN: number (negative to debit), note?: string } */
export const POST = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { user: adminAdjustBalance(Number(id), body) };
});
