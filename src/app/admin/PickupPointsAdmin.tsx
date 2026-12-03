"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PickupPointCard } from "@/components/PickupPointCard";
import { MAX_POINTS, type PickupPoint } from "@/lib/pickupPoints/types";
import { PickupPointForm } from "./PickupPointForm";
import styles from "./admin.module.css";

type ListState = { kind: "loading" } | { kind: "error" } | { kind: "ok"; points: PickupPoint[] };

/** The list of pickup points, with add, edit and delete. */
export function PickupPointsAdmin() {
  const router = useRouter();
  const [list, setList] = useState<ListState>({ kind: "loading" });
  /** The point in the form, "new" for an empty form, or null for the list. */
  const [editing, setEditing] = useState<PickupPoint | "new" | null>(null);
  const [toDelete, setToDelete] = useState<PickupPoint | null>(null);
  const [message, setMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/pickup-points", { cache: "no-store" });
      const body = (await response.json()) as { ok: boolean; points: PickupPoint[] };
      setList(body.ok ? { kind: "ok", points: body.points } : { kind: "error" });
    } catch {
      setList({ kind: "error" });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function backToList(text: string) {
    await load(); // first the new list, then the message that it changed
    setEditing(null);
    setMessage(text);
    // Move focus to the heading, because the form that had focus is gone.
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function askToDelete(point: PickupPoint) {
    setToDelete(point);
    setDeleteError("");
    dialogRef.current?.showModal();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      const response = await fetch(`/api/pickup-points/${toDelete.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(((await response.json()) as { message: string }).message);
      dialogRef.current?.close();
      backToList(`${toDelete.name} was deleted.`);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "That didn't work. Try again.");
    }
  }

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" });
    router.refresh();
  }

  if (editing) {
    return (
      <PickupPointForm
        point={editing === "new" ? null : editing}
        onSaved={(name) => backToList(`${name} was saved.`)}
        onCancel={() => backToList("")}
      />
    );
  }

  return (
    <main id="main" className={styles.main}>
      <div className={styles.row}>
        <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
          Pickup points
        </h1>
        <Button variant="ghost" onClick={signOut}>
          Sign out
        </Button>
      </div>
      <p className={styles.muted}>Drivers choose one of these places, and passengers see how to find it.</p>
      <p role="status" className={styles.status}>
        {message}
      </p>

      {list.kind === "loading" ? <p role="status">Loading pickup points…</p> : null}

      {list.kind === "error" ? (
        <Card>
          <p role="alert">The pickup points couldn&apos;t be loaded.</p>
          <Button variant="secondary" onClick={load}>
            Try again
          </Button>
        </Card>
      ) : null}

      {list.kind === "ok" ? (
        <>
          {list.points.length === 0 ? (
            <Card>
              <p>No pickup points yet. Add the first place where you meet your guests.</p>
            </Card>
          ) : (
            <ul className={styles.list}>
              {list.points.map((point) => (
                <li key={point.id}>
                  <Card>
                    <PickupPointCard point={point} />
                    <div className={styles.actions}>
                      <Button variant="secondary" onClick={() => setEditing(point)} aria-label={`Edit ${point.name}`}>
                        Edit
                      </Button>
                      <Button variant="ghost" onClick={() => askToDelete(point)} aria-label={`Delete ${point.name}`}>
                        Delete
                      </Button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          {list.points.length < MAX_POINTS ? (
            <Button onClick={() => setEditing("new")} fullWidth>
              Add a pickup point
            </Button>
          ) : (
            <p className={styles.muted}>You have the most pickup points you can have ({MAX_POINTS}).</p>
          )}
        </>
      ) : null}

      {/* showModal() keeps focus inside, Escape closes it, and focus goes back to the Delete button. */}
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="delete-title">
        <h2 id="delete-title">Delete {toDelete?.name}?</h2>
        <p>Drivers can no longer choose it. You can&apos;t undo this.</p>
        {deleteError ? <p role="alert">{deleteError}</p> : null}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => dialogRef.current?.close()}>
            Keep it
          </Button>
          <Button onClick={confirmDelete}>Delete</Button>
        </div>
      </dialog>
    </main>
  );
}
