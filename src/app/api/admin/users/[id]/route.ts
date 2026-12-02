import { route, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { adminUpdateUser } from "@/lib/server/users";

/** { role?, status?, newPassword?, name?, phone? } */
export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const body = await readJson(req);
  return { user: adminUpdateUser(admin, Number(id), body) };
});
