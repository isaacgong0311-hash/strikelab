"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Action";
import styles from "./finale.module.css";

/**
 * "Tell me when the next season opens" (migration 0028). One click to join
 * the list and one to leave it. Nothing is emailed from the app: the founder
 * writes to the list when the next season is scheduled.
 */
export default function NextSeasonCard({
  seasonId,
  nextName,
  initialOptedIn,
}: {
  /** The season the student is finishing; the row is keyed to it. */
  seasonId: string;
  /** "Season 2", or "the next season". */
  nextName: string;
  initialOptedIn: boolean;
}) {
  const [optedIn, setOptedIn] = useState(initialOptedIn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = nextName;
  const titleName = name.charAt(0).toUpperCase() + name.slice(1);

  async function change(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/seasons/interest", {
        method: next ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonId }),
      });
      const data = (await res.json().catch(() => ({}))) as { optedIn?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Couldn't save that");
      setOptedIn(data.optedIn ?? next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="next-season-title">
      <h2 id="next-season-title" className={styles.cardTitle}>{titleName} is next</h2>
      {optedIn ? (
        <>
          <p className={styles.done} role="status">
            You&apos;re on the list. We&apos;ll send one email to the address on your account when {name} opens.
          </p>
          <div className={styles.actions}>
            <Button variant="ghost" size="sm" onClick={() => change(false)} disabled={busy}>
              {busy ? "Saving…" : "Take me off the list"}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className={styles.help}>
            Get one email when {name} opens, sent to the address on your account. Nothing else, and you can take yourself off any time.
          </p>
          <div className={styles.actions}>
            <Button onClick={() => change(true)} disabled={busy}>
              {busy ? "Saving…" : `Tell me when ${name} opens`}
            </Button>
          </div>
        </>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  );
}
