import { NextResponse } from "next/server";
import { failed, saveFromRequest } from "@/lib/pickupPoints/api";
import { listPickupPoints } from "@/lib/pickupPoints/store";

/** GET is public: drivers and passengers need the list. POST adds one (signed in only). */
export async function GET() {
  try {
    const points = await listPickupPoints();
    return NextResponse.json({ ok: true, points }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failed(error);
  }
}

export function POST(request: Request) {
  return saveFromRequest(request);
}
