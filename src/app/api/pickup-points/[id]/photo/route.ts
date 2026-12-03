import { getPhoto } from "@/lib/pickupPoints/store";
import { isTripId } from "@/lib/trip";

/** GET /api/pickup-points/<id>/photo?v=<version>: the photo, for everyone. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTripId(id)) return new Response("Not found", { status: 404 });
  try {
    const photo = await getPhoto(id);
    if (!photo) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(photo), {
      headers: {
        "Content-Type": "image/jpeg",
        "X-Content-Type-Options": "nosniff",
        // The address changes with every new photo, so this one can be kept.
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("Not available", { status: 503 });
  }
}
