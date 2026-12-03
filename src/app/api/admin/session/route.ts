import { NextResponse } from "next/server";
import {
  SESSION_SECONDS,
  adminConfigured,
  attemptAllowed,
  createSession,
  passwordIsCorrect,
  sessionCookie,
} from "@/lib/admin/auth";

/** POST signs in to the CMS, DELETE signs out. */

function problem(message: string, status: number) {
  return NextResponse.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  if (!adminConfigured()) return problem("Sign-in isn't set up yet. Set ADMIN_PASSWORD on the server.", 503);

  try {
    if (!(await attemptAllowed(request))) return problem("Too many tries. Wait 15 minutes and try again.", 429);
  } catch {
    return problem("Sign-in isn't available right now. Try again soon.", 503);
  }

  const body: unknown = await request.json().catch(() => null);
  const password = (body as { password?: unknown } | null)?.password;
  if (typeof password !== "string" || !passwordIsCorrect(password)) return problem("Wrong password.", 401);

  return NextResponse.json(
    { ok: true },
    { headers: { "Set-Cookie": sessionCookie(createSession(), SESSION_SECONDS) } },
  );
}

export function DELETE() {
  return NextResponse.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("", 0) } });
}
