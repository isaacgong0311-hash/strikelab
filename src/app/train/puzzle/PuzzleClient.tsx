"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Action";
import { shareLink, useTrain } from "@/components/train/useTrain";
import styles from "@/components/train/train.module.css";
import { trackTrainFinish } from "@/lib/analytics";
import { localDateKey } from "@/lib/progress/streak";
import { dateForPuzzle, isCorrectAnswer, puzzleByNumber, puzzleNumberFor, type Puzzle } from "@/lib/train/puzzles";
import { puzzleShareText, puzzleShareUrl } from "@/lib/train/share";

const ARCHIVE_DAYS = 30;

function longDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

function Level({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className={styles.level} role="img" aria-label={`Level ${level} of 3`}>
      {[1, 2, 3].map((i) => <i key={i} className={i <= level ? styles.on : ""} />)}
    </span>
  );
}

function PuzzleCard({ n, puzzle, solvedBefore, streak, onSolved }: { n: number; puzzle: Puzzle; solvedBefore: boolean; streak: number; onSolved: () => void }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);
  const solved = result === "right";
  const open = solved || revealed;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setTries((t) => t + 1);
    if (isCorrectAnswer(puzzle, input)) {
      setResult("right");
      onSolved();
      trackTrainFinish("puzzle", tries + 1);
    } else {
      setResult("wrong");
    }
  };


  return (
    <article className={`${styles.panel} ${styles.puzzleCard}`} aria-labelledby="puzzle-title">
      <p className={styles.puzzleMeta}>
        <span className={styles.num}>#{n}</span>
        <span>{longDate(dateForPuzzle(n))}</span>
        <span>{puzzle.topic}</span>
        <span>Level<Level level={puzzle.level} /></span>
      </p>
      <h1 id="puzzle-title" className={styles.h2}>{puzzle.title}</h1>
      <div className={styles.puzzleText}>
        {puzzle.prompt.map((p, i) => <p key={i}>{p}</p>)}
      </div>

      {!open && (
        <form onSubmit={submit} noValidate>
          <div className={styles.answerForm}>
            <label htmlFor="puzzle-answer" className="sl-visually-hidden">Your answer</label>
            <input
              id="puzzle-answer"
              className={`${styles.answer} ${result === "wrong" ? styles.shake : ""}`}
              value={input}
              onChange={(e) => { setInput(e.target.value); if (result === "wrong") setResult(null); }}
              inputMode="text"
              autoComplete="off"
              placeholder="Your answer"
              aria-describedby="puzzle-format"
            />
            <Button type="submit">Check</Button>
          </div>
          <p id="puzzle-format" className={styles.answerFormat}>
            {puzzle.format}.{!Number.isInteger(puzzle.answer) && !/fraction/i.test(puzzle.format) ? " Fractions like 3/8 work too." : ""}
          </p>
          {result === "wrong" && (
            <p className={`${styles.feedback} ${styles.feedbackBad}`} role="alert">
              Not quite{tries > 1 ? ` (${tries} tries)` : ""}. {hint ? "Take another look at the hint." : "Try again, or take a hint."}
            </p>
          )}
          {hint && <p className={styles.hint}><strong>Hint.</strong> {puzzle.hint}</p>}
          <div className={styles.linkRow}>
            {!hint && <button type="button" className={styles.ghostBtn} onClick={() => setHint(true)}>Show a hint</button>}
            <button type="button" className={styles.ghostBtn} onClick={() => setRevealed(true)}>Show the solution</button>
          </div>
        </form>
      )}

      {solved && (
        <p className={`${styles.feedback} ${styles.feedbackGood}`} role="status">
          Right{tries === 1 ? " on the first try" : `, in ${tries} tries`}.
        </p>
      )}
      {!solved && revealed && solvedBefore && <p className={styles.fine}>You solved this one before.</p>}

      {open && (
        <section className={styles.solution} aria-labelledby="solution-title">
          <h2 id="solution-title" className={styles.h3}>Solution</h2>
          <p className={styles.answerIs} style={{ marginTop: "0.5rem" }}>Answer: <span className={styles.num}>{puzzle.answerText}</span></p>
          <ol>
            {puzzle.solution.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
          {solved && (
            <div className={styles.shareBox}>
              <pre className={styles.shareText} aria-label="Your result, ready to share">{puzzleShareText({ n, tries, hinted: hint, streak })}</pre>
              <div className={styles.linkRow} style={{ marginTop: 0 }}>
                <Button onClick={async () => setShared(await shareLink(puzzleShareText({ n, tries, hinted: hint, streak }), puzzleShareUrl(n)))}>
                  Share without spoilers
                </Button>
                {shared === "copied" && <span className={styles.copied} role="status">Copied: paste it in your group chat</span>}
              </div>
            </div>
          )}
        </section>
      )}
    </article>
  );
}

export default function PuzzleClient({ requested, serverToday }: { requested: number | null; serverToday: number }) {
  const { state, hydrated, streak, recordPuzzle } = useTrain();
  const [today, setToday] = useState(serverToday);

  // The server only knows UTC; the puzzle day is the visitor's own calendar day.
  useEffect(() => {
    const t = window.setTimeout(() => setToday(puzzleNumberFor(localDateKey(new Date()))), 0);
    return () => window.clearTimeout(t);
  }, []);

  const n = requested !== null && requested >= 1 && requested <= today ? requested : today;
  const puzzle = puzzleByNumber(n);
  const archive = Array.from({ length: Math.min(ARCHIVE_DAYS, today) }, (_, i) => today - i);

  return (
    <>
      <PuzzleCard key={n} n={n} puzzle={puzzle} solvedBefore={!!state.solved[puzzle.id]} streak={streak} onSolved={() => recordPuzzle(puzzle.id)} />

      {hydrated && (
        <p className={styles.fine}>
          {streak > 0 ? <>Training streak: <span className={styles.num}>{streak}</span> {streak === 1 ? "day" : "days"}. </> : null}
          A new puzzle goes up every day at midnight, your time.
          {n !== today && <> <Link href="/train/puzzle" className={styles.textLink}>Go to today&apos;s puzzle</Link></>}
        </p>
      )}

      <section className={styles.archive} aria-labelledby="archive-title">
        <h2 id="archive-title" className={styles.h3}>Recent puzzles</h2>
        <ul className={styles.archiveList}>
          {archive.map((k) => {
            const p = puzzleByNumber(k);
            const done = hydrated && !!state.solved[p.id];
            return (
              <li key={k}>
                <Link href={k === today ? "/train/puzzle" : `/train/puzzle?n=${k}`} aria-current={k === n ? "page" : undefined} scroll={false}>
                  <span className={styles.archiveNum}>#{k}</span>
                  <span><span className={styles.archiveTitle}>{p.title}</span><span className={styles.archiveTopic}>{p.topic}{k === today ? " · today" : ""}</span></span>
                  <span className={styles.check}>{done ? "Solved" : ""}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
