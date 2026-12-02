import { route } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { listAllInquiries } from "@/lib/server/inquiries";

export const GET = route(async () => {
  await requireAdmin();
  return { inquiries: listAllInquiries() };
});
