import { route, readJson, rateLimit } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { createSupportTicket, listUserTickets } from "@/lib/server/inquiries";

export const GET = route(async () => {
  const user = await requireUser();
  return { tickets: listUserTickets(user.id) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`ticket:${user.id}`, 10, 60 * 60_000);
  const body = await readJson(req);
  return { ticket: createSupportTicket(body, user) };
});
