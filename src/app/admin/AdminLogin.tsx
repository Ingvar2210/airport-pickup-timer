"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { TextField } from "@/components/TextField";
import styles from "./admin.module.css";

export function AdminLogin() {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = passwordRef.current?.value ?? "";
    if (!password) return showError("Enter the password.");

    setBusy(true);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.ok) return router.refresh(); // the server now shows the CMS
      showError(((await response.json()) as { message: string }).message);
    } catch {
      showError("Couldn't reach the server. Check your connection.");
    }
    setBusy(false);
  }

  function showError(message: string) {
    setError(message);
    passwordRef.current?.focus();
  }

  return (
    <main id="main" className={styles.main}>
      <h1 className={styles.title}>Sign in</h1>
      <p className={styles.muted}>For shuttle companies and guesthouses that meet guests at Keflavík.</p>
      <form onSubmit={signIn} noValidate>
        <Card>
          <TextField
            ref={passwordRef}
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            error={error}
            required
          />
          <Button type="submit" fullWidth disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </Card>
      </form>
    </main>
  );
}
