import { route } from "@/lib/server/http";
import { getHeroSlides } from "@/lib/server/content";

export const GET = route(async () => {
  return Response.json({ slides: await getHeroSlides() });
});
