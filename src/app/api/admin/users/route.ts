import { route } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { listUsers } from "@/lib/server/users";

export const GET = route(async () => {
  await requireAdmin();
  return { users: listUsers() };
});
