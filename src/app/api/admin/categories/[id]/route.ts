import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { deleteCategory, renameCategory } from "@/lib/server/catalog";

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { categories: renameCategory(Number(id), body.name) };
});

export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  return { categories: deleteCategory(Number(id)) };
});
