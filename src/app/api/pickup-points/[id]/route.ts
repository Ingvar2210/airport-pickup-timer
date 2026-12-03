import { NextResponse } from "next/server";
import { failed, notSignedIn, saveFromRequest } from "@/lib/pickupPoints/api";
import { deletePickupPoint } from "@/lib/pickupPoints/store";

/** PUT changes a pickup point, DELETE removes it. Signed in only. */

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  return saveFromRequest(request, (await params).id);
}

export async function DELETE(request: Request, { params }: Context) {
  const denied = notSignedIn(request);
  if (denied) return denied;
  try {
    await deletePickupPoint((await params).id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}
