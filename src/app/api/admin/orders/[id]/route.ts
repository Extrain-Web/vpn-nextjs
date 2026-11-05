import { route, readJson, oneOf } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { refundOrder, replaceOrderCredentials } from "@/lib/server/orders";

/** { action: "replace", indexes?: number[] } | { action: "refund" } */
export const POST = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  const action = oneOf(body.action, "Action", ["replace", "refund"] as const);
  if (action === "refund") return { order: refundOrder(id) };
  const indexes = Array.isArray(body.indexes) ? body.indexes.map(Number).filter(Number.isInteger) : undefined;
  return { order: replaceOrderCredentials(id, indexes) };
});
