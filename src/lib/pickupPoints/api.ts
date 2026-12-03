import "server-only";
import { NextResponse } from "next/server";
import { requestIsAdmin } from "@/lib/admin/auth";
import { CmsError, savePickupPoint } from "./store";
import { fieldErrors, pickupPointInput } from "./types";

/** The shared parts of the pickup point routes. */

export function notSignedIn(request: Request) {
  if (requestIsAdmin(request)) return null;
  return NextResponse.json({ ok: false, message: "Sign in again to save your changes." }, { status: 401 });
}

export function failed(error: unknown) {
  if (error instanceof CmsError) {
    const errors = error.field ? { [error.field]: error.message } : {};
    return NextResponse.json({ ok: false, message: error.message, errors }, { status: error.status });
  }
  console.error("CMS error:", error instanceof Error ? error.message : "unknown");
  return NextResponse.json({ ok: false, message: "That didn't work. Try again in a moment." }, { status: 503 });
}

/** Checks and saves what the form sent. Without an id it adds a new point. */
export async function saveFromRequest(request: Request, id?: string) {
  const denied = notSignedIn(request);
  if (denied) return denied;

  const parsed = pickupPointInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Check the fields below.", errors: fieldErrors(parsed.error) },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json({ ok: true, point: await savePickupPoint(parsed.data, id) });
  } catch (error) {
    return failed(error);
  }
}
