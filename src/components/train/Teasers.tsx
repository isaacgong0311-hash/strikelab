"use client";

import { useEffect, useState } from "react";
import { localDateKey } from "@/lib/progress/streak";
import { puzzleByNumber, puzzleNumberFor } from "@/lib/train/puzzles";
import DiceFace from "./DiceFace";
import { prefersReducedMotion } from "./useTrain";
import styles from "./train.module.css";

const DEMO = [
  { q: "47 × 8", a: "376" },
  { q: "15% of 340", a: "51" },
  { q: "936 ÷ 12", a: "78" },
  { q: "0.75 × 48", a: "36" },
] as const;

/** A looping, decorative replay of the sprint: a prompt, the answer typed, next. */
export function SprintTeaser() {
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState<string>(DEMO[0].a);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let step = 0;
    let index = 0;
    const id = window.setInterval(() => {
      const answer = DEMO[index].a;
      step += 1;
      if (step <= answer.length) setTyped(answer.slice(0, step));
      else if (step > answer.length + 4) {
        index = (index + 1) % DEMO.length;
        step = 0;
        setI(index);
        setTyped("");
      }
    }, 240);
    // Start the loop from an empty box so the first frame matches the server.
    const first = window.setTimeout(() => setTyped(""), 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, []);

  const done = typed === DEMO[i].a;
  return (
    <div className={styles.teaserMath} aria-hidden="true">
      <div className={styles.teaserPrompt}>{DEMO[i].q}</div>
      <div className={`${styles.teaserAnswer} ${done ? styles.teaserAnswerOk : ""}`}>
        {typed}
        {!done && <span className={styles.caret} />}
      </div>
      <div className={styles.teaserTimer} />
    </div>
  );
}

/** Decorative: two dice shown, one face-down, a quote, and a fill on the tape. */
export function MarketTeaser() {
  return (
    <div className={styles.teaserMarket} aria-hidden="true">
      <div className={styles.teaserDice}>
        <DiceFace value={5} size={44} />
        <DiceFace value={2} size={44} />
        <DiceFace value={null} size={44} />
      </div>
      <div className={styles.teaserQuote}>
        <span>Bid<strong>10</strong></span>
        <span>Ask<strong>12</strong></span>
      </div>
      <span className={styles.teaserFill}>Bought 1 from you at 12</span>
    </div>
  );
}

/** Today's puzzle title once the visitor's local date is known. */
export function PuzzleTeaser() {
  const [today, setToday] = useState<{ n: number; title: string; topic: string } | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const n = puzzleNumberFor(localDateKey(new Date()));
      const p = puzzleByNumber(n);
      setToday({ n, title: p.title, topic: p.topic });
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={styles.teaserPuzzle} aria-hidden="true">
      <span className={styles.teaserPuzzleMeta}>{today ? `#${today.n} · ${today.topic.toUpperCase()}` : "TODAY"}</span>
      <p className={styles.teaserPuzzleTitle}>{today ? today.title : "Today’s puzzle"}</p>
      <span className={styles.teaserPuzzleLine} />
      <span className={styles.teaserPuzzleLine} />
      <span className={styles.teaserPuzzleLine} />
      <div className={styles.teaserPuzzleAns}><span /><span /></div>
    </div>
  );
}
