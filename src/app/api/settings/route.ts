import { route } from "@/lib/server/http";
import { getSettings } from "@/lib/server/content";

export const GET = route(async () => {
  return Response.json({ settings: await getSettings() });
});
