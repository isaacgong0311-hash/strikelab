"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { shareLink } from "@/components/train/useTrain";
import { Button } from "@/components/ui/Action";
import { trackTrainFinish } from "@/lib/analytics";
import { BALLPARK_KEY, BETS, EMPTY_SAVED, MAX_SCORE, addPlay, betById, challengeUrl, dayLabel, formatAnswer, missBy, parseGuess, parseSaved, pointsFor, scoreOf, shareText, streakOf, type BetId, type Play, type Saved } from "@/lib/ballpark/game";
import { QUESTIONS_PER_DAY, dayNumberFor, questionsFor, type Question } from "@/lib/ballpark/questions";
import { localDateKey } from "@/lib/progress/streak";
import styles from "./ballpark.module.css";

function read(): Saved {
  try { return parseSaved(localStorage.getItem(BALLPARK_KEY)); } catch { return EMPTY_SAVED; }
}
function write(s: Saved) {
  try { localStorage.setItem(BALLPARK_KEY, JSON.stringify(s)); } catch { /* Private mode: the round still works, it just isn't remembered. */ }
}

/** Where the guess landed: 0 to twice the answer, with the bet's band around the middle. */
function Scale({ q, play }: { q: Question; play: Play }) {
  const pct = betById(play.bet).pct;
  const at = Math.min(100, (play.guess / (2 * q.answer)) * 100);
  const hit = pointsFor(q, play) > 0;
  return (
    <div className={styles.scale} aria-hidden="true">
      <span className={styles.band} style={{ left: `${50 - pct * 50}%`, width: `${pct * 100}%` }} />
      <span className={styles.truth} />
      <span className={styles.guessMark} data-hit={hit} style={{ left: `${at}%` }} />
    </div>
  );
}

function offBy(q: Question, guess: number): string {
  const miss = missBy(q, guess);
  if (miss < 0.0005) return "exactly right";
  if (guess > q.answer * 2.5) return `${(guess / q.answer).toLocaleString("en-US", { maximumFractionDigits: 1 })} times too high`;
  const pct = miss * 100;
  return `${pct < 1 ? "under 1" : Math.round(pct)}% too ${guess > q.answer ? "high" : "low"}`;
}

/**
 * The daily five. Everything is stored on this device, so there is nothing to
 * sign up for. `requested` is a shared or past day; `beat` is a friend's score.
 */
export default function Ballpark({ serverDay, requested = null, beat = null }: { serverDay: number; requested?: number | null; beat?: number | null }) {
  const [today, setToday] = useState(serverDay);
  const [saved, setSaved] = useState<Saved>(EMPTY_SAVED);
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);
  /** The question whose answer is showing, if any. */
  const [revealed, setRevealed] = useState<number | null>(null);
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  // The server knows UTC and nothing about this device: pick up both once here.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setToday(dayNumberFor(localDateKey(new Date())));
      setSaved(read());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // A friend in a later time zone can share a day that hasn't started here yet.
  const day = requested !== null && requested <= today + 1 ? requested : today;
  const questions = useMemo(() => questionsFor(day), [day]);
  const plays = saved.plays[day] ?? [];
  const index = revealed ?? Math.min(plays.length, QUESTIONS_PER_DAY - 1);
  const finished = plays.length === QUESTIONS_PER_DAY && revealed === null;
  const q = questions[index];
  const score = scoreOf(questions, plays);
  const typed = parseGuess(input);
  const streak = streakOf(saved.onTime, today);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (finished ? doneRef : revealed !== null ? nextRef : inputRef).current?.focus();
  }, [finished, revealed]);

  function bet(id: BetId) {
    if (typed === null) { setError(true); inputRef.current?.focus(); return; }
    const next = addPlay(read(), day, today, { guess: typed, bet: id });
    write(next);
    // Where storage is blocked, carry the round in memory instead.
    const kept = (read().plays[day]?.length ?? 0) > plays.length ? next : addPlay(saved, day, today, { guess: typed, bet: id });
    setSaved(kept);
    setRevealed(plays.length);
    setInput("");
    setError(false);
    moveFocus.current = true;
    const all = kept.plays[day] ?? [];
    if (all.length === QUESTIONS_PER_DAY) trackTrainFinish("ballpark", scoreOf(questions, all));
  }

  if (finished) {
    const diff = beat === null ? 0 : score - beat;
    return (
      <section className={styles.game} aria-labelledby="ballpark-done">
        <p className={styles.top}><span>Ballpark #{day}</span><span>{dayLabel(day)}</span></p>
        <h2 id="ballpark-done" ref={doneRef} tabIndex={-1} className={styles.final}>
          <span className={styles.finalScore}>{score}</span> <span className={styles.outOf}>out of {MAX_SCORE}</span>
        </h2>
        {beat !== null && (
          <p className={styles.versus}>
            {diff > 0 ? `You beat your friend's ${beat} by ${diff}.` : diff === 0 ? `You tied your friend at ${beat}.` : `Your friend's ${beat} wins by ${-diff}.`}
          </p>
        )}
        <ol className={styles.recap}>
          {questions.map((item, i) => {
            const pts = pointsFor(item, plays[i]);
            return (
              <li key={i}>
                <span className={styles.square} data-bet={pts ? plays[i].bet : "miss"} aria-hidden="true" />
                <span className={styles.recapText}>
                  <span>{item.prompt}</span>
                  <span className={styles.recapAnswer}>{formatAnswer(item.answer, item.unit)}. You said {formatAnswer(plays[i].guess, item.unit)}.</span>
                </span>
                <span className={styles.recapPts}>{pts}<span className="sl-visually-hidden"> points</span></span>
              </li>
            );
          })}
        </ol>
        <div className={styles.actions}>
          <Button className={styles.big} onClick={async () => setShared(await shareLink(shareText(day, questions, plays, streak), challengeUrl(day, score)))}>
            Challenge a friend
          </Button>
          <span role="status" className={styles.fine}>
            {shared === "copied" ? "Copied. Paste it in a chat." : shared === "failed" ? "Not shared. Try again." : ""}
          </span>
        </div>
        <p className={styles.fine}>
          {streak > 0 && <>{streak}-day streak. </>}
          {day < today
            ? <Link href="/play" className={styles.link}>Play today&apos;s five</Link>
            : <>Five new questions at midnight.{day > 1 && !saved.plays[day - 1] && <> <Link href={`/play?d=${day - 1}`} className={styles.link}>Play yesterday&apos;s</Link></>}</>}
        </p>
      </section>
    );
  }

  const showing = revealed !== null ? plays[revealed] : null;
  const won = showing ? pointsFor(q, showing) : 0;
  return (
    <section className={styles.game} aria-label={`Ballpark number ${day}`}>
      <p className={styles.top}>
        <span>Ballpark #{day}</span>
        <span>Score <strong>{score}</strong></span>
      </p>
      {beat !== null && <p className={styles.versus}>A friend scored {beat}. Beat it.</p>}
      <ol className={styles.steps} aria-label={`Question ${index + 1} of ${QUESTIONS_PER_DAY}`}>
        {questions.map((item, i) => (
          <li key={i} data-state={plays[i] ? (pointsFor(item, plays[i]) ? plays[i].bet : "miss") : i === index ? "now" : "todo"} />
        ))}
      </ol>
      <p className={styles.category}>{q.category}</p>
      <h2 className={styles.prompt} id="ballpark-q">{q.prompt}</h2>

      {showing ? (
        <div className={styles.reveal}>
          <div role="status">
            <p className={styles.answer}>{formatAnswer(q.answer, q.unit)} <span className={styles.unit}>{q.unit === "$" || q.unit === "%" ? "" : q.unit}</span></p>
            <p className={styles.verdict} data-hit={won > 0}>
              <strong>{won > 0 ? `+${won} points.` : "No points."}</strong> You said {formatAnswer(showing.guess, q.unit)}, {offBy(q, showing.guess)}.
            </p>
          </div>
          <Scale q={q} play={showing} />
          <p className={styles.why}>{q.why}</p>
          <Button ref={nextRef} className={styles.big} onClick={() => { moveFocus.current = true; setRevealed(null); }}>
            {plays.length === QUESTIONS_PER_DAY ? "See your score" : "Next question"}
          </Button>
        </div>
      ) : (
        <form onSubmit={(e) => e.preventDefault()} noValidate>
          <label htmlFor="ballpark-guess" className={styles.label}>Your best guess</label>
          <div className={styles.field} data-error={error}>
            {q.unit === "$" && <span aria-hidden="true">$</span>}
            <input
              id="ballpark-guess" ref={inputRef} value={input} inputMode="decimal" autoComplete="off" placeholder="0"
              aria-describedby="ballpark-help" aria-invalid={error}
              onChange={(e) => { setInput(e.target.value); setError(false); }}
            />
            {q.unit && q.unit !== "$" && <span>{q.unit}</span>}
          </div>
          <p id="ballpark-help" className={styles.help} data-error={error} role={error ? "alert" : undefined}>
            {error ? "Type a number above zero first." : typed !== null && typed >= 1000 ? `That's ${formatAnswer(typed, q.unit)}.` : "No calculator. A rough number is the point."}
          </p>
          <fieldset className={styles.bets}>
            <legend>How close are you? Pick one to lock it in.</legend>
            <div>
              {BETS.map((b) => (
                <button key={b.id} type="button" data-bet={b.id} onClick={() => bet(b.id)}>
                  <span>{b.label}</span><strong>{b.points} <span>points</span></strong>
                </button>
              ))}
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}
