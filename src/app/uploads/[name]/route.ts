import { connection, type NextRequest } from "next/server";
import { readUpload } from "@/lib/server/uploads";

/** Serves images uploaded from the admin panel (stored in data/uploads). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  await connection();
  const { name } = await params;
  const file = await readUpload(name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
