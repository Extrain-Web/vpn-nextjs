import { revalidateTag } from "next/cache";
import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { getSettings, saveSettings, SITE_SETTINGS_TAG } from "@/lib/server/settings";

export const GET = route(async () => {
  await requireAdmin();
  return { settings: getSettings() };
});

export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req);
  const settings = saveSettings(body);
  // Page titles are cached with `use cache`; expire them right away.
  revalidateTag(SITE_SETTINGS_TAG, { expire: 0 });
  return { settings };
});
