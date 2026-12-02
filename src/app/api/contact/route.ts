import { route, readJson, rateLimit, clientIp } from "@/lib/server/http";
import { createContactInquiry } from "@/lib/server/inquiries";
import { getCurrentUserRow } from "@/lib/server/auth";

export const POST = route(async (req) => {
  rateLimit(`contact:${clientIp(req)}`, 8, 15 * 60_000);
  const body = await readJson(req);
  const user = await getCurrentUserRow();
  const inquiry = createContactInquiry(body, user);
  return { inquiry: { id: inquiry.id } };
});
