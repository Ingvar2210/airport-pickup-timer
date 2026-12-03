import { z } from "zod";

/**
 * A pickup point: where a shuttle company or guesthouse meets its guests.
 * The company edits these in the CMS (/admin). Browser-safe.
 */
export type PickupPoint = {
  id: string;
  name: string;
  /** Where at the airport, for example "Outside arrivals, door 2". */
  place: string;
  instructions: string;
  /** `version` changes with every new photo, so browsers never show an old one. */
  photo: { alt: string; version: string } | null;
};

export const MAX_POINTS = 20;
/** Photos are made small in the browser before they are sent. */
export const MAX_PHOTO_BYTES = 400_000;

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .max(max, `Use at most ${max} characters.`);

/** What the CMS form sends. The same rules run in the browser and on the server. */
export const pickupPointInput = z
  .object({
    name: text("a name", 60),
    place: text("where it is", 80),
    instructions: text("instructions for the passenger", 500),
    photoAlt: z.string().trim().max(200, "Use at most 200 characters."),
    /** Keep the saved photo, remove it, or a new JPEG as base64 text. */
    photo: z.union([
      z.literal("keep"),
      z.literal("remove"),
      z.object({ jpegBase64: z.string().max(Math.ceil(MAX_PHOTO_BYTES * 1.4)) }),
    ]),
  })
  .superRefine((value, context) => {
    // The brief: every photo needs a description for people who can't see it.
    if (typeof value.photo === "object" && !value.photoAlt) {
      context.addIssue({ code: "custom", path: ["photoAlt"], message: "Describe the photo for people who can't see it." });
    }
  });

export type PickupPointInput = z.infer<typeof pickupPointInput>;
export type FieldErrors = Partial<Record<"name" | "place" | "instructions" | "photoAlt" | "photo", string>>;

/** The first problem for each field, to show next to it. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof FieldErrors;
    errors[field] ??= issue.message;
  }
  return errors;
}

export function photoUrl(point: PickupPoint): string | null {
  return point.photo ? `/api/pickup-points/${point.id}/photo?v=${point.photo.version}` : null;
}
