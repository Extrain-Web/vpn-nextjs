import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { getContent, saveContent } from "@/lib/server/settings";

export const GET = route(async () => {
  await requireAdmin();
  return { content: getContent() };
});

export const PUT = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req);
  return { content: saveContent(body) };
});
