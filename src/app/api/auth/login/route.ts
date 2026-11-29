import { getDb } from "@/lib/server/db";
import { createSession, toPublicUser, type UserDoc } from "@/lib/server/auth";
import { verifyPassword } from "@/lib/server/password";
import { HttpError, readJson, route, str } from "@/lib/server/http";

export const POST = route(async (req) => {
  const body = await readJson(req);
  const email = str(body.email, 200).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) throw new HttpError(400, "Please enter your email and password.");

  const db = await getDb();
  const user = await db.collection<UserDoc>("users").findOne({ email });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, "Incorrect email or password.");
  }
  await createSession(user._id);
  return Response.json({ user: toPublicUser(user) });
});
