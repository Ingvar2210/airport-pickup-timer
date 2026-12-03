import "server-only";
import { redis, redisConfigured, redisGetJson, redisSetJson } from "@/lib/redis";
import { newTripId } from "@/lib/trip";
import { MAX_PHOTO_BYTES, MAX_POINTS, type PickupPoint, type PickupPointInput } from "./types";

/**
 * Saves the pickup points: in Redis on the live site, in memory while
 * developing and in tests. On the live site we never fall back to memory,
 * because the company's work would disappear.
 */

const LIST_KEY = "cms:pickup-points";
const photoKey = (id: string) => `cms:photo:${id}`;

// On globalThis, so it survives when the dev server reloads the code.
const globalStore = globalThis as { cmsMemory?: Map<string, string> };
const memory = (globalStore.cmsMemory ??= new Map<string, string>());

async function read<T>(key: string): Promise<T | null> {
  if (redisConfigured()) return redisGetJson<T>(key);
  if (process.env.NODE_ENV === "production") throw new Error("The CMS needs Redis.");
  const value = memory.get(key);
  return value ? (JSON.parse(value) as T) : null;
}

async function write(key: string, value: unknown): Promise<void> {
  if (redisConfigured()) return redisSetJson(key, value);
  if (process.env.NODE_ENV === "production") throw new Error("The CMS needs Redis.");
  memory.set(key, JSON.stringify(value));
}

async function remove(key: string): Promise<void> {
  if (redisConfigured()) await redis(["DEL", key]);
  else memory.delete(key);
}

/** A problem with what the company sent, with a message we can show. */
export class CmsError extends Error {
  constructor(
    public status: 400 | 404,
    message: string,
    public field?: "photo" | "photoAlt",
  ) {
    super(message);
  }
}

/** Checks that the photo really is a JPEG: every JPEG starts with FF D8 FF. */
function checkPhoto(jpegBase64: string): void {
  const bytes = Buffer.from(jpegBase64, "base64");
  if (bytes.length > MAX_PHOTO_BYTES) throw new CmsError(400, "The photo is too big.", "photo");
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    throw new CmsError(400, "That file isn't a photo we can use.", "photo");
  }
}

export async function listPickupPoints(): Promise<PickupPoint[]> {
  return (await read<PickupPoint[]>(LIST_KEY)) ?? [];
}

export async function getPhoto(id: string): Promise<Buffer | null> {
  const base64 = await read<string>(photoKey(id));
  return base64 ? Buffer.from(base64, "base64") : null;
}

/** Adds a point, or changes one when `id` is given. */
export async function savePickupPoint(input: PickupPointInput, id?: string): Promise<PickupPoint> {
  const points = await listPickupPoints();
  const existing = points.find((point) => point.id === id);
  if (id && !existing) throw new CmsError(404, "That pickup point doesn't exist any more.");
  if (!id && points.length >= MAX_POINTS) throw new CmsError(400, `You can have at most ${MAX_POINTS} pickup points.`);

  const pointId = id ?? newTripId();
  let photo = existing?.photo ?? null;
  if (typeof input.photo === "object") {
    checkPhoto(input.photo.jpegBase64);
    await write(photoKey(pointId), input.photo.jpegBase64);
    photo = { alt: input.photoAlt, version: newTripId() };
  } else if (input.photo === "remove") {
    photo = null;
  } else if (photo) {
    if (!input.photoAlt) throw new CmsError(400, "Describe the photo for people who can't see it.", "photoAlt");
    photo = { ...photo, alt: input.photoAlt };
  }

  const { name, place, instructions } = input;
  const saved: PickupPoint = { id: pointId, name, place, instructions, photo };
  await write(LIST_KEY, existing ? points.map((point) => (point.id === id ? saved : point)) : [...points, saved]);
  if (input.photo === "remove") await remove(photoKey(pointId));
  return saved;
}

export async function deletePickupPoint(id: string): Promise<void> {
  const points = await listPickupPoints();
  if (!points.some((point) => point.id === id)) throw new CmsError(404, "That pickup point doesn't exist any more.");
  await write(LIST_KEY, points.filter((point) => point.id !== id));
  await remove(photoKey(id));
}

/** For tests only. */
export function clearPickupPoints() {
  memory.clear();
}
