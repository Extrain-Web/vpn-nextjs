import { route } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { adminOverview } from "@/lib/server/overview";

export const GET = route(async () => {
  await requireAdmin();
  return adminOverview();
});
