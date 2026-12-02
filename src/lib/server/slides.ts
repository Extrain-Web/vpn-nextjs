import "server-only";
import { col, nextId, NO_ID, nowIso } from "./db";
import { ICON_KEYS } from "@/lib/defaults";
import { badRequest, bool, notFound, str, urlOrPath } from "./http";
import type { HeroSlide, HeroStat, IconKey } from "@/lib/types";

interface SlideRow {
  id: number;
  badge_text: string;
  badge_icon: string;
  title: string;
  highlight_text: string;
  description: string;
  primary_btn_text: string;
  primary_btn_href: string;
  secondary_btn_text: string;
  secondary_btn_href: string;
  image_url: string;
  stats: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const slides = () => col<SlideRow>("hero_slides");

function toSlide(r: SlideRow): HeroSlide {
  let stats: HeroStat[] = [];
  try {
    stats = JSON.parse(r.stats);
  } catch {
    stats = [];
  }
  return {
    id: r.id,
    badgeText: r.badge_text,
    badgeIcon: ((ICON_KEYS as readonly string[]).includes(r.badge_icon) ? r.badge_icon : "zap") as IconKey,
    title: r.title,
    highlightText: r.highlight_text,
    description: r.description,
    primaryBtnText: r.primary_btn_text,
    primaryBtnHref: r.primary_btn_href,
    secondaryBtnText: r.secondary_btn_text,
    secondaryBtnHref: r.secondary_btn_href,
    imageUrl: r.image_url,
    stats,
    isActive: !!r.is_active,
    sortOrder: r.sort_order,
  };
}

export async function listSlides(activeOnly = false): Promise<HeroSlide[]> {
  const rows = await (await slides())
    .find(activeOnly ? { is_active: 1 } : {}, NO_ID)
    .sort({ sort_order: 1, id: 1 })
    .toArray();
  return rows.map(toSlide);
}

function parseSlide(input: Record<string, unknown>) {
  const statsIn = Array.isArray(input.stats) ? input.stats : [];
  if (statsIn.length > 3) throw badRequest("A slide can have at most 3 stat chips.");
  const stats: HeroStat[] = statsIn
    .map((s, i) => {
      const o = (s ?? {}) as Record<string, unknown>;
      return {
        value: str(o.value, `Stat chip ${i + 1} value`, { max: 30, optional: true }),
        label: str(o.label, `Stat chip ${i + 1} label`, { max: 40, optional: true }),
      };
    })
    .filter((s) => s.value || s.label);

  return {
    badgeText: str(input.badgeText, "Badge tagline", { max: 80 }),
    badgeIcon: (ICON_KEYS as readonly string[]).includes(String(input.badgeIcon)) ? String(input.badgeIcon) : "zap",
    title: str(input.title, "Headline", { max: 80 }),
    highlightText: str(input.highlightText, "Highlight text", { max: 80 }),
    description: str(input.description, "Description", { max: 400 }),
    primaryBtnText: str(input.primaryBtnText, "Primary button label", { max: 40, optional: true }),
    primaryBtnHref: urlOrPath(input.primaryBtnHref, "Primary button link", { optional: true }),
    secondaryBtnText: str(input.secondaryBtnText, "Secondary button label", { max: 40, optional: true }),
    secondaryBtnHref: urlOrPath(input.secondaryBtnHref, "Secondary button link", { optional: true }),
    imageUrl: urlOrPath(input.imageUrl, "Background image"),
    stats,
    isActive: input.isActive === undefined ? true : bool(input.isActive),
  };
}

function slideFields(s: ReturnType<typeof parseSlide>) {
  return {
    badge_text: s.badgeText,
    badge_icon: s.badgeIcon,
    title: s.title,
    highlight_text: s.highlightText,
    description: s.description,
    primary_btn_text: s.primaryBtnText,
    primary_btn_href: s.primaryBtnHref,
    secondary_btn_text: s.secondaryBtnText,
    secondary_btn_href: s.secondaryBtnHref,
    image_url: s.imageUrl,
    stats: JSON.stringify(s.stats),
    is_active: s.isActive ? 1 : 0,
  };
}

export async function createSlide(input: Record<string, unknown>): Promise<HeroSlide> {
  const s = parseSlide(input);
  const c = await slides();
  const top = await c.find({}, { projection: { _id: 0, sort_order: 1 } }).sort({ sort_order: -1 }).limit(1).next();
  const now = nowIso();
  const id = await nextId("hero_slides");
  await c.insertOne({ id, ...slideFields(s), sort_order: (top?.sort_order ?? -1) + 1, created_at: now, updated_at: now });
  return getSlide(id);
}

export async function getSlide(id: number): Promise<HeroSlide> {
  const row = await (await slides()).findOne({ id }, NO_ID);
  if (!row) throw notFound("Slide not found.");
  return toSlide(row);
}

export async function updateSlide(id: number, input: Record<string, unknown>): Promise<HeroSlide> {
  const existing = await getSlide(id);
  const s = parseSlide({ ...existing, ...input });
  await (await slides()).updateOne({ id }, { $set: { ...slideFields(s), updated_at: nowIso() } });
  return getSlide(id);
}

export async function deleteSlide(id: number) {
  await getSlide(id);
  await (await slides()).deleteOne({ id });
}

export async function reorderSlides(ids: number[]) {
  if (ids.length) {
    await (await slides()).bulkWrite(
      ids.map((id, idx) => ({ updateOne: { filter: { id }, update: { $set: { sort_order: idx } } } }))
    );
  }
  return listSlides(false);
}
