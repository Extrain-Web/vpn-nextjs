import { route, readJson, oneOf } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { deleteOrder, getOrder, refundOrder, replaceOrderCredentials, updateOrder } from "@/lib/server/orders";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return { order: getOrder(id, true) };
});

/** { status?, customerContact?, adminNote?, credentials?: string[] } */
export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { order: updateOrder(id, body) };
});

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

export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  deleteOrder(id);
  return { ok: true };
});
