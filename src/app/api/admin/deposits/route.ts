import { route } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { listAllDeposits } from "@/lib/server/deposits";

export const GET = route(async () => {
  await requireAdmin();
  return { deposits: listAllDeposits() };
});
