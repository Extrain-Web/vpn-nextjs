import { getDb } from "@/lib/server/db";
import { createSession, toPublicUser, type UserDoc } from "@/lib/server/auth";
import { hashPassword } from "@/lib/server/password";
import { HttpError, isEmail, readJson, route, str } from "@/lib/server/http";

export const POST = route(async (req) => {
  const body = await readJson(req);
  const name = str(body.name, 100);
  const email = str(body.email, 200).toLowerCase();
  const phone = str(body.phone, 100);
  const password = typeof body.password === "string" ? body.password : "";

  if (!name) throw new HttpError(400, "Please enter your name.");
  if (!isEmail(email)) throw new HttpError(400, "Please enter a valid email address.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");

  const db = await getDb();
  const users = db.collection<UserDoc>("users");
  if (await users.findOne({ email })) {
    throw new HttpError(409, "An account with this email already exists. Please log in.");
  }
  const doc: UserDoc = {
    name,
    email,
    phone,
    role: "customer",
    walletNGN: 0,
    passwordHash: await hashPassword(password),
    createdAt: new Date(),
  };
  const { insertedId } = await users.insertOne(doc);
  await createSession(insertedId);
  return Response.json({ user: toPublicUser({ ...doc, _id: insertedId }) });
});
