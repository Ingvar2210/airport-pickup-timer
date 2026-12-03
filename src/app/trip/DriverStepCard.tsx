"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import type { DriverStep } from "@/lib/trip";
import styles from "./trip.module.css";

const TEXT: Record<DriverStep, string> = {
  home: "Tap when you leave, so your passenger knows. Only tap while parked.",
  "on-the-way": "Your passenger can see that you're on the way. Drive safely.",
  "at-airport": "Your passenger can see that you're at the airport.",
};

type DriverStepCardProps = {
  step: DriverStep;
  onChange: (step: DriverStep) => void;
  error: string;
};

/** The driver tells the passenger: I'm on my way, I'm at the airport. */
export function DriverStepCard({ step, onChange, error }: DriverStepCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const tapped = useRef(false);

  // The button that was tapped disappears, so move focus to the next one.
  useEffect(() => {
    if (tapped.current) cardRef.current?.querySelector("button")?.focus();
    tapped.current = false;
  }, [step]);

  function tap(next: DriverStep) {
    tapped.current = true;
    onChange(next);
  }

  return (
    <div ref={cardRef}>
      <Card label="Tell your passenger">
        <p role="status" className={styles.muted}>
          {TEXT[step]}
        </p>
        <div className={styles.actions}>
          {step === "home" ? <Button onClick={() => tap("on-the-way")}>I&apos;m on my way</Button> : null}
          {step === "on-the-way" ? <Button onClick={() => tap("at-airport")}>I&apos;m at the airport</Button> : null}
          {step === "on-the-way" ? (
            <Button variant="ghost" onClick={() => tap("home")}>
              Undo
            </Button>
          ) : null}
          {step === "at-airport" ? (
            <Button variant="ghost" onClick={() => tap("on-the-way")}>
              Undo
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}
      </Card>
    </div>
  );
}
