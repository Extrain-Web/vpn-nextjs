import "server-only";
import { Binary } from "mongodb";
import { col, nowIso } from "./db";
import { badRequest } from "./http";
import { randomToken } from "./password";

const MAX_BYTES = 5 * 1024 * 1024;

export const UPLOAD_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** Uploaded images are stored in MongoDB (works on any host, no persistent disk needed). */
interface UploadDoc {
  name: string;
  type: string;
  size: number;
  data: Binary;
  created_at: string;
}

/** Checks the real file signature so renamed non-image files are rejected. */
function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.toString("ascii", 0, 3) === "GIF") return "gif";
  if (buf.toString("ascii", 4, 12) === "ftypavif") return "avif";
  return null;
}

export async function saveImageUpload(file: File): Promise<string> {
  if (!file || typeof file.arrayBuffer !== "function") throw badRequest("Please choose an image file.");
  if (file.size > MAX_BYTES) throw badRequest("Image is too large. Maximum size is 5 MB.");
  if (!MIME_TO_EXT[file.type]) throw badRequest("Only PNG, JPG, WEBP, GIF or AVIF images are allowed.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) throw badRequest("This file does not look like a valid image.");
  const name = `${Date.now().toString(36)}-${randomToken(9)}.${ext}`;
  await (await col<UploadDoc>("uploads")).insertOne({
    name,
    type: UPLOAD_TYPES[ext],
    size: buf.length,
    data: new Binary(buf),
    created_at: nowIso(),
  });
  return `/uploads/${name}`;
}

const SAFE_NAME = /^[a-z0-9_-]+\.(png|jpg|jpeg|webp|gif|avif)$/i;

export async function readUpload(name: string): Promise<{ data: Buffer; type: string } | null> {
  if (!SAFE_NAME.test(name)) return null;
  const doc = await (await col<UploadDoc>("uploads")).findOne({ name });
  if (!doc) return null;
  const ext = name.split(".").pop()!.toLowerCase();
  return { data: Buffer.from(doc.data.buffer), type: doc.type || UPLOAD_TYPES[ext] || "application/octet-stream" };
}
