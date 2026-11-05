import { route } from "@/lib/server/http";
import { getCurrentUser } from "@/lib/server/auth";

export const GET = route(async () => {
  return { user: await getCurrentUser() };
});
