"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Action";
import {
  addDays, CAUSES, isSorted, parseMisses, planFor, planText, PROBLEMS, REVIEW_KEY, showDate, summarize, testDays, TOPICS,
  type Miss,
} from "@/lib/amc8/review";
import styles from "./review.module.css";

type Step = "mark" | "sort" | "plan";
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function TestReview() {
  const [misses, setMisses] = useState<Miss[]>([]);
  const [step, setStep] = useState<Step>("mark");
  const [error, setError] = useState("");
  const [testDay, setTestDay] = useState("");
  const [copied, setCopied] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Saved marks load after mount so the server and first client render agree.
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = parseMisses(localStorage.getItem(REVIEW_KEY));
        if (saved.length) setMisses((now) => (now.length ? now : saved));
      } catch { /* Storage is blocked: start with a blank sheet. */ }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [step]);

  function save(next: Miss[]) {
    setMisses(next);
    setError("");
    try { localStorage.setItem(REVIEW_KEY, JSON.stringify(next)); } catch { /* It still works, it just isn't remembered. */ }
  }
  function go(next: Step) { moved.current = true; setError(""); setCopied(""); setStep(next); }
  const toggle = (n: number) =>
    save(misses.some((m) => m.n === n) ? misses.filter((m) => m.n !== n) : [...misses, { n }].sort((a, b) => a.n - b.n));
  const update = (n: number, patch: Partial<Miss>) => save(misses.map((m) => (m.n === n ? { ...m, ...patch } : m)));

  if (step === "mark") {
    return (
      <section className={styles.panel} aria-labelledby="review-step">
        <h2 id="review-step" ref={heading} tabIndex={-1} className={styles.h2}>Tap every problem you missed</h2>
        <div className={styles.grid}>
          {Array.from({ length: PROBLEMS }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" aria-label={`Problem ${n} missed`} aria-pressed={misses.some((m) => m.n === n)} onClick={() => toggle(n)}>{n}</button>
          ))}
        </div>
        <p className={styles.tally} role="status">
          {error || (misses.length ? `${PROBLEMS - misses.length} right, ${misses.length} missed` : "Count the ones you left blank too.")}
        </p>
        <Button className={styles.wide} onClick={() => (misses.length ? go("sort") : setError("Tap at least one problem first."))}>Next: what happened?</Button>
      </section>
    );
  }

  if (step === "sort") {
    const left = misses.filter((m) => !isSorted(m));
    return (
      <section className={styles.panel} aria-labelledby="review-step">
        <h2 id="review-step" ref={heading} tabIndex={-1} className={styles.h2}>What happened on each one?</h2>
        <ol className={styles.misses}>
          {misses.map((m) => (
            <li key={m.n}>
              <fieldset className={styles.choice}>
                <legend>Problem {m.n}</legend>
                <div>
                  {CAUSES.map((c) => (
                    <label key={c.id}>
                      <input type="radio" name={`cause-${m.n}`} checked={m.cause === c.id} onChange={() => update(m.n, { cause: c.id })} />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {m.cause === "stuck" && (
                <label className={styles.topic}>
                  <span>What was problem {m.n} about?</span>
                  <select value={m.topic ?? ""} onChange={(e) => update(m.n, { topic: TOPICS.find((t) => t.id === e.target.value)?.id })}>
                    <option value="">Pick the closest</option>
                    {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </label>
              )}
            </li>
          ))}
        </ol>
        <p className={styles.tally} role="status">{error}</p>
        <div className={styles.actions}>
          <Button onClick={() => (left.length ? setError(`Still to finish: ${left.map((m) => `#${m.n}`).join(", ")}`) : go("plan"))}>Show my plan</Button>
          <Button variant="ghost" onClick={() => go("mark")}>Back</Button>
        </div>
      </section>
    );
  }

  const today = localToday();
  const days = testDays(today);
  // After this year's window there is no date to aim at, so plan two weeks.
  const target = days.includes(testDay) ? testDay : days[0] ?? addDays(today, 14);
  const { score, known, counts } = summarize(misses);
  const sessions = planFor(misses, today, target);
  async function copy() {
    try { await navigator.clipboard.writeText(planText(misses, sessions)); setCopied("Copied."); }
    catch { setCopied("Couldn't copy. Select the plan and copy it by hand."); }
  }
  return (
    <section className={styles.panel} aria-labelledby="review-step">
      <h2 id="review-step" ref={heading} tabIndex={-1} className={styles.score}><span>{score}</span> out of {PROBLEMS}</h2>
      <p className={styles.finding}>
        {known > 0
          ? <>You knew how to do <strong>{known} of the {misses.length}</strong> you missed. Win those back and you&apos;re at <strong>{score + known}</strong>.</>
          : <>None of your misses were slips. Your next points come from new math{counts[2].problems.length ? " and a faster pace" : ""}.</>}
      </p>
      <ul className={styles.causes}>
        {counts.filter((c) => c.problems.length).map((c) => (
          <li key={c.id} data-known={c.known}>
            <span>{c.label}</span>
            <span className={styles.bar} aria-hidden="true"><i style={{ width: `${(c.problems.length / misses.length) * 100}%` }} /></span>
            <span className={styles.count}>{plural(c.problems.length, "problem")}</span>
          </li>
        ))}
      </ul>
      <div className={styles.planHead}>
        <h3 className={styles.h2}>Your plan</h3>
        {days.length > 0 && (
          <label className={styles.when}>
            <span>Test day</span>
            <select value={target} onChange={(e) => { setTestDay(e.target.value); setCopied(""); }}>
              {days.map((d) => <option key={d} value={d}>{showDate(d)}</option>)}
            </select>
          </label>
        )}
      </div>
      <ol className={styles.plan}>
        {sessions.map((s) => (
          <li key={s.date}><time dateTime={s.date}>{showDate(s.date)}</time><div><strong>{s.title}</strong><p>{s.body}</p></div></li>
        ))}
      </ol>
      <div className={styles.actions}>
        <Button onClick={copy}>Copy my plan</Button>
        <Button variant="secondary" onClick={() => { save([]); go("mark"); }}>Review another test</Button>
        <Button variant="ghost" onClick={() => go("sort")}>Back</Button>
      </div>
      <p className={styles.tally} role="status">{copied}</p>
    </section>
  );
}
