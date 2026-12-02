import "server-only";
import { all, one, run, nowIso, tx } from "./db";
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
}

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

export function listSlides(activeOnly = false): HeroSlide[] {
  const rows = all<SlideRow>(
    `SELECT * FROM hero_slides ${activeOnly ? "WHERE is_active = 1" : ""} ORDER BY sort_order, id`
  );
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

export function createSlide(input: Record<string, unknown>): HeroSlide {
  const s = parseSlide(input);
  const max = one<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM hero_slides");
  const now = nowIso();
  const res = run(
    `INSERT INTO hero_slides (badge_text, badge_icon, title, highlight_text, description, primary_btn_text,
      primary_btn_href, secondary_btn_text, secondary_btn_href, image_url, stats, is_active, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    s.badgeText,
    s.badgeIcon,
    s.title,
    s.highlightText,
    s.description,
    s.primaryBtnText,
    s.primaryBtnHref,
    s.secondaryBtnText,
    s.secondaryBtnHref,
    s.imageUrl,
    JSON.stringify(s.stats),
    s.isActive ? 1 : 0,
    (max?.m ?? -1) + 1,
    now,
    now
  );
  return getSlide(Number(res.lastInsertRowid));
}

export function getSlide(id: number): HeroSlide {
  const row = one<SlideRow>("SELECT * FROM hero_slides WHERE id = ?", id);
  if (!row) throw notFound("Slide not found.");
  return toSlide(row);
}

export function updateSlide(id: number, input: Record<string, unknown>): HeroSlide {
  const existing = getSlide(id);
  const s = parseSlide({ ...existing, ...input });
  run(
    `UPDATE hero_slides SET badge_text = ?, badge_icon = ?, title = ?, highlight_text = ?, description = ?,
      primary_btn_text = ?, primary_btn_href = ?, secondary_btn_text = ?, secondary_btn_href = ?, image_url = ?,
      stats = ?, is_active = ?, updated_at = ? WHERE id = ?`,
    s.badgeText,
    s.badgeIcon,
    s.title,
    s.highlightText,
    s.description,
    s.primaryBtnText,
    s.primaryBtnHref,
    s.secondaryBtnText,
    s.secondaryBtnHref,
    s.imageUrl,
    JSON.stringify(s.stats),
    s.isActive ? 1 : 0,
    nowIso(),
    id
  );
  return getSlide(id);
}

export function deleteSlide(id: number) {
  getSlide(id);
  run("DELETE FROM hero_slides WHERE id = ?", id);
}

export function reorderSlides(ids: number[]) {
  tx(() => {
    ids.forEach((id, idx) => run("UPDATE hero_slides SET sort_order = ? WHERE id = ?", idx, id));
  });
  return listSlides(false);
}
