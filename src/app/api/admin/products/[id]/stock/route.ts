import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { addStock, deleteStockItems, listAvailableStock, parseStockLines } from "@/lib/server/catalog";

/** Unsold credentials (inventory) of a product. */
export const GET = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return { items: listAvailableStock(id) };
});

/** Bulk upload: one credential per line. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  const added = addStock(id, parseStockLines(body.lines));
  return { added, items: listAvailableStock(id) };
});

export const DELETE = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson<{ ids?: unknown }>(req);
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isInteger) : [];
  deleteStockItems(id, ids);
  return { items: listAvailableStock(id) };
});
