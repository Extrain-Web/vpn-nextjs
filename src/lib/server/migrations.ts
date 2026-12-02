import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { flagToCode, stripEmoji } from "@/lib/emoji";

type Row = Record<string, unknown>;

function cleanJson(value: string, fix: (data: Record<string, unknown>) => void): string {
  try {
    const data = JSON.parse(value);
    fix(data);
    return JSON.stringify(data);
  } catch {
    return value;
  }
}

/** Recursively strips emoji from every string in a JSON value. */
function deepStrip(v: unknown): unknown {
  if (typeof v === "string") return stripEmoji(v);
  if (Array.isArray(v)) return v.map(deepStrip);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepStrip(x)]));
  }
  return v;
}

/**
 * v2: the storefront uses lucide icons instead of emoji. Remove emoji from data that
 * was seeded or typed earlier and turn flag emoji into country codes ("🇺🇸" → "US").
 */
export function migrateRemoveEmoji(db: DatabaseSync) {
  for (const p of db.prepare("SELECT id, name, description, rules FROM products").all() as Row[]) {
    let rules = String(p.rules ?? "[]");
    try {
      rules = JSON.stringify(deepStrip(JSON.parse(rules)));
    } catch {
      /* keep the stored value */
    }
    db.prepare("UPDATE products SET name = ?, description = ?, rules = ? WHERE id = ?").run(
      stripEmoji(String(p.name)),
      stripEmoji(String(p.description ?? "")),
      rules,
      String(p.id)
    );
  }

  for (const o of db.prepare("SELECT id, product_name FROM orders").all() as Row[]) {
    db.prepare("UPDATE orders SET product_name = ? WHERE id = ?").run(stripEmoji(String(o.product_name)), String(o.id));
  }

  for (const s of db.prepare("SELECT * FROM hero_slides").all() as Row[]) {
    db.prepare(
      `UPDATE hero_slides SET badge_text = ?, title = ?, highlight_text = ?, description = ?,
        primary_btn_text = ?, secondary_btn_text = ?, stats = ? WHERE id = ?`
    ).run(
      stripEmoji(String(s.badge_text)),
      stripEmoji(String(s.title)),
      stripEmoji(String(s.highlight_text)),
      stripEmoji(String(s.description)),
      stripEmoji(String(s.primary_btn_text ?? "")),
      stripEmoji(String(s.secondary_btn_text ?? "")),
      JSON.stringify(deepStrip(JSON.parse(String(s.stats ?? "[]")))),
      Number(s.id)
    );
  }

  const site = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
  if (site) {
    const next = cleanJson(site.value, (d) => {
      for (const key of ["siteName", "siteTagline", "logoSubtitle", "announcementText", "warrantyPolicyText", "bankAccountName", "bankName"]) {
        if (typeof d[key] === "string") d[key] = stripEmoji(d[key] as string);
      }
    });
    db.prepare("UPDATE settings SET value = ? WHERE key = 'site'").run(next);
  }

  const content = db.prepare("SELECT value FROM settings WHERE key = 'content'").get() as { value: string } | undefined;
  if (content) {
    const next = cleanJson(content.value, (d) => {
      for (const listKey of ["aboutServers", "aboutLocations"]) {
        const list = d[listKey];
        if (Array.isArray(list)) {
          for (const item of list as Record<string, unknown>[]) item.flag = flagToCode(String(item.flag ?? ""));
        }
      }
      for (const [k, v] of Object.entries(d)) {
        if (k === "aboutServers" || k === "aboutLocations") {
          d[k] = (v as Record<string, unknown>[]).map((item) => ({ ...(deepStrip(item) as object), flag: item.flag }));
        } else {
          d[k] = deepStrip(v);
        }
      }
    });
    db.prepare("UPDATE settings SET value = ? WHERE key = 'content'").run(next);
  }
}
