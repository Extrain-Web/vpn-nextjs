import "server-only";
import { connection } from "next/server";
import type { NextRequest } from "next/server";

/** An error that is safe to show to the user, with an HTTP status code. */
export class HttpError extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const badRequest = (msg: string, extra?: Record<string, unknown>) => new HttpError(400, msg, extra);
export const unauthorized = (msg = "Please sign in to continue.") => new HttpError(401, msg);
export const forbidden = (msg = "You do not have permission to do this.") => new HttpError(403, msg);
export const notFound = (msg = "Not found.") => new HttpError(404, msg);
export const conflict = (msg: string, extra?: Record<string, unknown>) => new HttpError(409, msg, extra);

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (req: NextRequest, ctx: Ctx<P>) => Promise<Response | unknown> | Response | unknown;

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Wraps a route handler:
 * - forces request-time execution (sync SQLite reads must never be prerendered),
 * - blocks cross-site mutation requests (CSRF protection),
 * - converts thrown HttpErrors into JSON error responses,
 * - serialises plain return values as JSON.
 */
export function route<P = Record<string, string>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    await connection();
    try {
      if (MUTATING.has(req.method)) assertSameOrigin(req);
      const result = await handler(req, ctx);
      if (result instanceof Response) return result;
      return Response.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json({ error: err.message, ...(err.extra ?? {}) }, { status: err.status });
      }
      console.error(`[api] ${req.method} ${req.nextUrl.pathname} failed:`, err);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return; // same-origin fetches from older browsers / server tools
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw forbidden("Cross-site request blocked.");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw forbidden("Cross-site request blocked.");
  }
}

export async function readJson<T = Record<string, unknown>>(req: NextRequest): Promise<T> {
  const type = req.headers.get("content-type") || "";
  if (!type.includes("application/json")) throw badRequest("Expected a JSON request body.");
  try {
    const body = await req.json();
    if (!body || typeof body !== "object") throw new Error("not an object");
    return body as T;
  } catch {
    throw badRequest("Invalid JSON request body.");
  }
}

// ---------- small validation helpers ----------

export function str(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number; optional?: boolean; trim?: boolean } = {}
): string {
  const { min = 1, max = 2000, optional = false, trim = true } = opts;
  if (value === undefined || value === null || value === "") {
    if (optional) return "";
    throw badRequest(`${field} is required.`);
  }
  if (typeof value !== "string" && typeof value !== "number") throw badRequest(`${field} must be text.`);
  const s = trim ? String(value).trim() : String(value);
  if (!optional && s.length < min) throw badRequest(`${field} is required.`);
  if (s.length > 0 && s.length < min) throw badRequest(`${field} must be at least ${min} characters.`);
  if (s.length > max) throw badRequest(`${field} must be at most ${max} characters.`);
  return s;
}

export function num(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number; integer?: boolean } = {}
): number {
  const n = typeof value === "string" ? Number(value.trim()) : Number(value);
  if (value === "" || value === null || value === undefined || !Number.isFinite(n)) {
    throw badRequest(`${field} must be a valid number.`);
  }
  if (opts.integer && !Number.isInteger(n)) throw badRequest(`${field} must be a whole number.`);
  if (opts.min !== undefined && n < opts.min) throw badRequest(`${field} must be at least ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max) throw badRequest(`${field} must be at most ${opts.max}.`);
  return n;
}

export function bool(value: unknown): boolean {
  return value === true || value === 1 || value === "true" || value === "1";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function email(value: unknown, field = "Email address"): string {
  const s = str(value, field, { max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(s)) throw badRequest(`Please enter a valid ${field.toLowerCase()}.`);
  return s;
}

export function oneOf<T extends string>(value: unknown, field: string, options: readonly T[]): T {
  if (typeof value === "string" && (options as readonly string[]).includes(value)) return value as T;
  throw badRequest(`${field} is invalid.`);
}

/** Accepts absolute http(s) URLs, site-relative paths (/products) or uploaded files (/uploads/x.png). */
export function urlOrPath(value: unknown, field: string, opts: { optional?: boolean } = {}): string {
  const s = str(value, field, { max: 2000, optional: opts.optional });
  if (!s) return s;
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:") return s;
  } catch {
    /* fallthrough */
  }
  throw badRequest(`${field} must be a valid link (https://… or /page).`);
}

// ---------- simple in-memory rate limiter ----------

type Bucket = { count: number; resetAt: number };
const g = globalThis as typeof globalThis & { __nexvpnRate?: Map<string, Bucket> };
const buckets = (g.__nexvpnRate ??= new Map<string, Bucket>());

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  b.count += 1;
  if (b.count > limit) {
    const secs = Math.ceil((b.resetAt - now) / 1000);
    throw new HttpError(429, `Too many attempts. Please wait ${secs} seconds and try again.`);
  }
}

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}
