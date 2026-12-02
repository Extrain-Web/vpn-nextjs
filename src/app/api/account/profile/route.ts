import { route, readJson } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { updateProfile } from "@/lib/server/users";

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req);
  return { user: updateProfile(user, body) };
});
