import { getDb } from "./db";
import { DEFAULT_HERO_SLIDES, DEFAULT_SETTINGS } from "@/lib/defaults";
import type { HeroSlide, SiteSettings } from "@/types/store";

export async function getSettings(): Promise<SiteSettings> {
  const db = await getDb();
  const doc = await db.collection<{ _id: string } & Partial<SiteSettings>>("settings").findOne({ _id: "site" });
  const { _id, ...rest } = doc ?? { _id: "site" };
  void _id;
  return { ...DEFAULT_SETTINGS, ...rest };
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  const db = await getDb();
  const doc = await db.collection<{ _id: string; slides: HeroSlide[] }>("content").findOne({ _id: "hero" });
  return doc?.slides?.length ? doc.slides : DEFAULT_HERO_SLIDES;
}
