import { getDb } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { readJson, route } from "@/lib/server/http";
import { getSettings } from "@/lib/server/content";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import type { SiteSettings } from "@/types/store";

export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson<Record<string, unknown>>(req);
  // Only accept known keys, with the same type as the default value.
  const update: Partial<SiteSettings> = {};
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]) {
    const value = body[key];
    const expected = typeof DEFAULT_SETTINGS[key];
    if (value === undefined) continue;
    if (expected === "boolean") (update as Record<string, unknown>)[key] = !!value;
    else if (typeof value === "string" || typeof value === "number")
      (update as Record<string, unknown>)[key] = String(value).trim().slice(0, 2000);
  }
  const db = await getDb();
  await db.collection<{ _id: string }>("settings").updateOne({ _id: "site" }, { $set: update }, { upsert: true });
  return Response.json({ settings: await getSettings() });
});
