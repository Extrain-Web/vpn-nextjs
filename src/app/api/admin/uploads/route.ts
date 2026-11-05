import { route, badRequest } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { saveImageUpload } from "@/lib/server/uploads";

/** multipart/form-data with a single `file` field. Returns { url: "/uploads/..." } */
export const POST = route(async (req) => {
  await requireAdmin();
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("Please upload the image as form data.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("Please choose an image file.");
  return { url: await saveImageUpload(file) };
});
