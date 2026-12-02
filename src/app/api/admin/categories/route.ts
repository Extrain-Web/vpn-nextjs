import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { createCategory, listCategories, reorderCategories } from "@/lib/server/catalog";

export const GET = route(async () => {
  await requireAdmin();
  return { categories: listCategories() };
});

export const POST = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req);
  return { categories: createCategory(body.name) };
});

/** Save a new display order: { ids: number[] } */
export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson<{ ids?: unknown }>(req);
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isInteger) : [];
  return { categories: reorderCategories(ids) };
});
