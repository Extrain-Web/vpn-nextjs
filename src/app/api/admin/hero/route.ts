import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, readJson, route, str } from "@/lib/server/http";
import type { HeroSlide } from "@/types/store";

const FIELDS: (keyof Omit<HeroSlide, "id">)[] = [
  "badgeText", "title", "highlightText", "description",
  "primaryBtnText", "primaryBtnHref", "secondaryBtnText", "secondaryBtnHref",
  "imageUrl", "stat1Value", "stat1Label", "stat2Value", "stat2Label",
];

export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson<{ slides?: unknown }>(req);
  if (!Array.isArray(body.slides) || body.slides.length === 0 || body.slides.length > 10) {
    throw new HttpError(400, "Provide between 1 and 10 slides.");
  }
  const slides: HeroSlide[] = body.slides.map((raw, i) => {
    const s = (raw ?? {}) as Record<string, unknown>;
    const slide = { id: Number(s.id) || i + 1 } as HeroSlide;
    for (const f of FIELDS) slide[f] = str(s[f], 1000);
    return slide;
  });
  const db = await getDb();
  await db.collection<{ _id: string }>("content").updateOne({ _id: "hero" }, { $set: { slides } }, { upsert: true });
  return Response.json({ slides });
});
