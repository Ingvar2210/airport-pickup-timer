import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { redis, redisConfigured } from "@/lib/redis";

/**
 * Sign-in for the CMS. The company has one password, in ADMIN_PASSWORD on
 * the server. After signing in, the browser gets a signed cookie:
 *
 *   "<when it expires>.<signature>"
 *
 * Only the server can make the signature, so nobody can make a cookie
 * themselves or change the date in theirs.
 */

export const SESSION_COOKIE = "apice_admin";
export const SESSION_SECONDS = 8 * 60 * 60;
const MIN_PASSWORD_LENGTH = 12;
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW_SECONDS = 15 * 60;

/** The password from the server's settings, or null when it's missing or too short. */
function adminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD ?? "";
  return password.length >= MIN_PASSWORD_LENGTH ? password : null;
}

export function adminConfigured(): boolean {
  return adminPassword() !== null;
}

function sign(text: string, password: string): string {
  return createHmac("sha256", password).update(`apice-admin:${text}`).digest("hex");
}

/** Compares in constant time, so the answer's speed gives nothing away. */
function same(a: string, b: string): boolean {
  const left = createHmac("sha256", "compare").update(a).digest();
  const right = createHmac("sha256", "compare").update(b).digest();
  return timingSafeEqual(left, right);
}

export function passwordIsCorrect(attempt: string): boolean {
  const password = adminPassword();
  return password !== null && same(attempt, password);
}

export function createSession(now = Date.now()): string {
  const password = adminPassword();
  if (!password) throw new Error("ADMIN_PASSWORD is not set.");
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, password)}`;
}

export function sessionIsValid(session: string | undefined, now = Date.now()): boolean {
  const password = adminPassword();
  if (!password || !session) return false;
  const [expires, signature = ""] = session.split(".");
  return same(signature, sign(expires, password)) && Number(expires) > now;
}

export function sessionCookie(value: string, maxAge: number): string {
  // HttpOnly: scripts can't read it. SameSite=Strict: other sites can't use it.
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

/** Is this request from someone signed in to the CMS? */
export function requestIsAdmin(request: Request): boolean {
  const cookies = (request.headers.get("cookie") ?? "").split(/;\s*/);
  const cookie = cookies.find((entry) => entry.startsWith(`${SESSION_COOKIE}=`));
  return sessionIsValid(cookie?.slice(SESSION_COOKIE.length + 1));
}

// --- Too many wrong passwords ------------------------------------------------

const attempts = new Map<string, { count: number; until: number }>();

/** Counts a sign-in attempt. Returns false after 10 tries in 15 minutes. */
export async function attemptAllowed(request: Request, now = Date.now()): Promise<boolean> {
  // Vercel sets this header itself, so a visitor can't fake it there.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

  if (redisConfigured()) {
    const key = `admin:attempts:${visitor}`;
    const count = Number(await redis(["INCR", key]));
    if (count === 1) await redis(["EXPIRE", key, ATTEMPT_WINDOW_SECONDS]);
    return count <= MAX_ATTEMPTS;
  }

  const entry = attempts.get(visitor);
  const current = entry && entry.until > now ? entry : { count: 0, until: now + ATTEMPT_WINDOW_SECONDS * 1000 };
  current.count += 1;
  attempts.set(visitor, current);
  return current.count <= MAX_ATTEMPTS;
}

/** For tests only. */
export function clearAttempts() {
  attempts.clear();
}
