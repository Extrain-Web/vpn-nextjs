import { route } from "@/lib/server/http";
import { getPublicSiteData } from "@/lib/server/settings";

export const GET = route(async () => getPublicSiteData());
