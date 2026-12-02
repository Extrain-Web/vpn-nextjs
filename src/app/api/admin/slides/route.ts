import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { createSlide, listSlides, reorderSlides } from "@/lib/server/slides";

export const GET = route(async () => {
  await requireAdmin();
  return { slides: listSlides(false) };
});

export const POST = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req);
  return { slide: createSlide(body) };
});

/** Save a new display order: { ids: number[] } */
export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson<{ ids?: unknown }>(req);
  const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter(Number.isInteger) : [];
  return { slides: reorderSlides(ids) };
});
