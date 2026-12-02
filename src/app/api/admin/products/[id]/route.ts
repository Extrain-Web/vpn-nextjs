import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { deleteProduct, getProduct, listCategories, updateProduct } from "@/lib/server/catalog";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return { product: await getProduct(id, { includeInactive: true }), categories: await listCategories() };
});

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { product: await updateProduct(id, body) };
});

export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  await deleteProduct(id);
  return { ok: true };
});
