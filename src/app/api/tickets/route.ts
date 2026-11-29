import { getDb } from "@/lib/server/db";
import { getCurrentUser } from "@/lib/server/auth";
import { HttpError, isEmail, nextId, readJson, route, str } from "@/lib/server/http";
import { toTicket } from "@/lib/server/serialize";

// Contact form and dashboard support tickets. Works logged in or out.
export const POST = route(async (req) => {
  const user = await getCurrentUser();
  const body = await readJson(req);
  const name = str(body.name, 100) || user?.name || "";
  const email = (str(body.email, 200) || user?.email || "").toLowerCase();
  const handle = str(body.handle, 100) || user?.phone || "";
  const orderId = str(body.orderId, 50) || "N/A";
  const subject = str(body.subject, 200);
  const message = str(body.message, 5000);

  if (!name) throw new HttpError(400, "Please enter your name.");
  if (!isEmail(email)) throw new HttpError(400, "Please enter a valid email address.");
  if (!subject) throw new HttpError(400, "Please enter a subject.");
  if (!message) throw new HttpError(400, "Please describe your issue.");

  const db = await getDb();
  const ticket = {
    id: await nextId(db, "QRY"),
    userId: user?._id ?? null,
    name,
    email,
    handle,
    orderId,
    subject,
    message,
    status: "Unread",
    createdAt: new Date(),
  };
  const { insertedId } = await db.collection("tickets").insertOne(ticket);
  return Response.json({ ticket: toTicket({ ...ticket, _id: insertedId }) });
});
