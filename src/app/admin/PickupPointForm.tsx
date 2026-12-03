"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { TextArea } from "@/components/TextArea";
import { TextField } from "@/components/TextField";
import {
  type FieldErrors,
  type PickupPoint,
  type PickupPointInput,
  fieldErrors,
  photoUrl,
  pickupPointInput,
} from "@/lib/pickupPoints/types";
import { shrinkPhoto } from "./shrinkPhoto";
import styles from "./admin.module.css";

type Props = {
  /** null for a new point. */
  point: PickupPoint | null;
  onSaved: (name: string) => void;
  onCancel: () => void;
};

export function PickupPointForm({ point, onSaved, onCancel }: Props) {
  const [name, setName] = useState(point?.name ?? "");
  const [place, setPlace] = useState(point?.place ?? "");
  const [instructions, setInstructions] = useState(point?.instructions ?? "");
  const [photoAlt, setPhotoAlt] = useState(point?.photo?.alt ?? "");
  const [photo, setPhoto] = useState<PickupPointInput["photo"]>("keep");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const photoId = useId();

  useEffect(() => headingRef.current?.focus(), []);

  const preview =
    typeof photo === "object"
      ? `data:image/jpeg;base64,${photo.jpegBase64}`
      : photo === "keep" && point
        ? photoUrl(point)
        : null;

  async function choosePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setPhoto({ jpegBase64: await shrinkPhoto(file) });
      setErrors((previous) => ({ ...previous, photo: undefined }));
    } catch {
      event.target.value = "";
      setErrors((previous) => ({ ...previous, photo: "That file isn't a photo we can use. Try a JPG or PNG." }));
    }
  }

  /** Shows the errors and moves focus to the first field that has one. */
  function showErrors(found: FieldErrors, text: string) {
    setErrors(found);
    setMessage(text);
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
    );
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = { name, place, instructions, photoAlt, photo };

    const parsed = pickupPointInput.safeParse(input);
    const found = parsed.success ? {} : fieldErrors(parsed.error);
    if (preview && !photoAlt.trim()) found.photoAlt = "Describe the photo for people who can't see it.";
    if (Object.keys(found).length > 0) return showErrors(found, "Check the fields below.");

    setBusy(true);
    try {
      const response = await fetch(point ? `/api/pickup-points/${point.id}` : "/api/pickup-points", {
        method: point ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (response.ok) return onSaved(name.trim());
      const body = (await response.json()) as { message: string; errors?: FieldErrors };
      showErrors(body.errors ?? {}, body.message);
    } catch {
      showErrors({}, "Couldn't reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main id="main" className={styles.main}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        {point ? "Edit pickup point" : "Add a pickup point"}
      </h1>
      <form ref={formRef} onSubmit={save} noValidate>
        <Card>
          {message ? <p role="alert">{message}</p> : null}
          <TextField
            label="Name"
            hint="For example: Blue Shuttle stop"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
            maxLength={60}
            required
          />
          <TextField
            label="Where at the airport"
            hint="For example: Car park P1, next to the bus stops"
            value={place}
            onChange={(event) => setPlace(event.target.value)}
            error={errors.place}
            maxLength={80}
            required
          />
          <TextArea
            label="How the passenger finds it"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            error={errors.instructions}
            maxLength={500}
            required
          />

          <div className={styles.photoField}>
            <label className="micro" htmlFor={photoId}>
              Photo (optional)
            </label>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small preview of the chosen photo
              <img className={styles.preview} src={preview} alt={photoAlt || "The chosen photo"} />
            ) : null}
            <input
              id={photoId}
              className={styles.file}
              type="file"
              accept="image/*"
              onChange={choosePhoto}
              aria-invalid={errors.photo ? true : undefined}
              aria-describedby={errors.photo ? `${photoId}-error` : undefined}
            />
            {errors.photo ? (
              <p id={`${photoId}-error`} className={styles.error}>
                {errors.photo}
              </p>
            ) : null}
            {preview ? (
              <Button variant="ghost" onClick={() => setPhoto("remove")}>
                Remove photo
              </Button>
            ) : null}
          </div>

          {preview ? (
            <TextField
              label="Describe the photo"
              hint="For people who can't see it. For example: A blue bus sign by the exit"
              value={photoAlt}
              onChange={(event) => setPhotoAlt(event.target.value)}
              error={errors.photoAlt}
              maxLength={200}
              required
            />
          ) : null}

          <div className={styles.actions}>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </Card>
      </form>
    </main>
  );
}
