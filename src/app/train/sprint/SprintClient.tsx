"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Action";
import { shareLink, useTrain } from "@/components/train/useTrain";
import styles from "@/components/train/train.module.css";
import { trackTrainFinish } from "@/lib/analytics";
import {
  OP_LABELS,
  SPRINT_MODES,
  SPRINT_SECONDS,
  isRight,
  makeQuestion,
  summarize,
  type SprintAnswer,
  type SprintMode,
  type SprintQuestion,
} from "@/lib/train/mentalMath";
import { freshSeed, seededRandom, type Rand } from "@/lib/train/rng";
import { sprintChallengeUrl, sprintShareText } from "@/lib/train/share";

type Phase = "ready" | "running" | "done";

export default function SprintClient({ challenge = null }: { challenge?: { beat: number; mode: SprintMode } | null }) {
  const { state, hydrated, recordDrill } = useTrain();
  const [mode, setMode] = useState<SprintMode>(challenge?.mode ?? "standard");
  const [phase, setPhase] = useState<Phase>("ready");
  const [question, setQuestion] = useState<SprintQuestion | null>(null);
  const [input, setInput] = useState("");
  const [answers, setAnswers] = useState<SprintAnswer[]>([]);
  const [msLeft, setMsLeft] = useState(SPRINT_SECONDS * 1000);
  const [qKey, setQKey] = useState(0);
  const [flash, setFlash] = useState<"ok" | "skip" | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [shared, setShared] = useState<"shared" | "copied" | "failed" | null>(null);

  const randRef = useRef<Rand | null>(null);
  const endsAtRef = useRef(0);
  const askedAtRef = useRef(0);
  const answersRef = useRef<SprintAnswer[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const nextQuestion = useCallback(() => {
    if (!randRef.current) return;
    setQuestion(makeQuestion(mode, randRef.current));
    setQKey((k) => k + 1);
    setInput("");
    askedAtRef.current = performance.now();
  }, [mode]);

  const start = () => {
    randRef.current = seededRandom(freshSeed());
    answersRef.current = [];
    setAnswers([]);
    setNewBest(false);
    setShared(null);
    endsAtRef.current = performance.now() + SPRINT_SECONDS * 1000;
    setMsLeft(SPRINT_SECONDS * 1000);
    setPhase("running");
    nextQuestion();
  };

  const finish = useCallback(() => {
    setPhase("done");
    const correct = answersRef.current.filter((a) => a.correct).length;
    setNewBest(recordDrill(`sprint-${mode}`, correct));
    trackTrainFinish(`sprint-${mode}`, correct);
  }, [mode, recordDrill]);

  useEffect(() => {
    if (phase !== "running") return;
    inputRef.current?.focus();
    const id = window.setInterval(() => {
      const left = Math.max(0, endsAtRef.current - performance.now());
      setMsLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        finish();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, finish]);

  const log = (correct: boolean) => {
    if (!question) return;
    const entry = { op: question.op, correct, ms: performance.now() - askedAtRef.current };
    answersRef.current = [...answersRef.current, entry];
    setAnswers(answersRef.current);
    setFlash(correct ? "ok" : "skip");
    nextQuestion();
  };

  const onChange = (value: string) => {
    setInput(value);
    if (question && isRight(question, value)) log(true);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      log(false);
    }
  };

  const correct = answers.filter((a) => a.correct).length;
  const secondsLeft = Math.ceil(msLeft / 1000);
  const label = SPRINT_MODES[mode].label;
  // A friend's score only counts as the target in the mode it was set in.
  const target = challenge && challenge.mode === mode ? challenge.beat : null;

  if (phase === "running" && question) {
    return (
      <div className={`${styles.panel} ${styles.arena}`}>
        <div className={styles.arenaBar}>
          <span className={styles.arenaStat}>
            Right<strong aria-live="off">{correct}</strong>
            {target !== null && <span className={styles.target}>{correct > target ? "Ahead of your friend" : `Friend: ${target}`}</span>}
          </span>
          <span className={styles.arenaStat}>
            Time left
            <strong>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</strong>
          </span>
        </div>
        <div className={styles.timerTrack} aria-hidden="true">
          <div className={`${styles.timerFill} ${secondsLeft <= 10 ? styles.timerLow : ""}`} style={{ transform: `scaleX(${msLeft / (SPRINT_SECONDS * 1000)})` }} />
        </div>
        <p key={qKey} className={`${styles.prompt} ${styles.promptIn}`} id="sprint-prompt">{question.prompt}</p>
        <div className={styles.answerRow}>
          <input
            ref={inputRef}
            className={`${styles.answer} ${flash === "ok" ? styles.flashOk : flash === "skip" ? styles.shake : ""}`}
            value={input}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onAnimationEnd={() => setFlash(null)}
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            aria-labelledby="sprint-prompt"
            aria-describedby="sprint-help"
          />
        </div>
        <p id="sprint-help" className={styles.answerHint}>A right answer moves on by itself. Enter skips.</p>
      </div>
    );
  }

  if (phase === "done") {
    const s = summarize(answers);
    const slowest = s.byOp[0];
    const maxSeconds = Math.max(...s.byOp.map((o) => o.seconds), 1);
    const best = state.best[`sprint-${mode}`];
    return (
      <div className={`${styles.panel} ${styles.result}`} role="status">
        <p className={styles.drillMeta}>{label} sprint, 2 minutes</p>
        <p className={styles.bigScore}><strong>{s.correct}</strong><span>right</span></p>
        {target !== null && (
          <p className={`${styles.versus} ${s.correct > target ? styles.versusWon : ""}`}>
            {s.correct > target
              ? `You beat your friend's ${target} by ${s.correct - target}.`
              : s.correct === target
                ? `Tied with your friend at ${target}.`
                : `${target - s.correct} short of your friend's ${target}. One more go?`}
          </p>
        )}
        {newBest ? (
          <p className={styles.newBest}>New personal best</p>
        ) : best !== undefined ? (
          <p className={styles.fine}>Your best in {label} is <span className={styles.num}>{best}</span>.</p>
        ) : null}
        <dl className={styles.statGrid}>
          <div><dt>Skipped</dt><dd>{s.skipped}</dd></div>
          <div><dt>Seconds per answer</dt><dd>{s.pace ?? "–"}</dd></div>
          <div><dt>Slowest</dt><dd>{slowest ? OP_LABELS[slowest.op] : "–"}</dd></div>
        </dl>
        {s.byOp.length > 0 && (
          <>
            <h2 className={styles.h3} style={{ marginTop: "1.5rem" }}>Average seconds per right answer</h2>
            <ul className={styles.bars}>
              {s.byOp.map((o, i) => (
                <li key={o.op} className={styles.bar}>
                  <span>{OP_LABELS[o.op]}</span>
                  <span className={styles.barTrack}>
                    <span className={`${styles.barFill} ${i === 0 ? styles.barFillSlow : ""}`} style={{ display: "block", width: `${(o.seconds / maxSeconds) * 100}%`, animationDelay: `${i * 70}ms` }} />
                  </span>
                  <span className={styles.barVal}>{o.seconds}s</span>
                </li>
              ))}
            </ul>
            {slowest && <p className={styles.fine}>Your slowest kind was {OP_LABELS[slowest.op].toLowerCase()}. That is the one to drill.</p>}
          </>
        )}
        <div className={styles.actions}>
          <Button onClick={start}>Play again</Button>
          <Button variant="ghost" onClick={() => setPhase("ready")}>Change mode</Button>
          {s.correct > 0 && (
            <Button variant="secondary" onClick={async () => setShared(await shareLink(sprintShareText(s.correct, label), sprintChallengeUrl(s.correct, mode)))}>
              Challenge a friend
            </Button>
          )}
          {shared === "copied" && <span className={styles.copied} role="status">Challenge link copied</span>}
        </div>
      </div>
    );
  }

  return (
    <div>
      {challenge && (
        <p className={styles.challenge} role="note">
          <strong>A friend got {challenge.beat} right</strong> in {SPRINT_MODES[challenge.mode].label} mode. Beat it.
        </p>
      )}
      <fieldset className={styles.modeGrid}>
        <legend>Pick a mode</legend>
        {(Object.keys(SPRINT_MODES) as SprintMode[]).map((m) => {
          const best = state.best[`sprint-${m}`];
          return (
            <label key={m} className={`${styles.mode} ${mode === m ? styles.modeOn : ""}`}>
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
              <span className={styles.modeName}>{SPRINT_MODES[m].label}</span>
              <span className={styles.modeDesc}>{SPRINT_MODES[m].description}</span>
              <span className={styles.modeBest}>
                {hydrated && best !== undefined ? <>Your best: <span className={styles.num}>{best}</span></> : "No score yet"}
              </span>
            </label>
          );
        })}
      </fieldset>
      <ul className={styles.rules}>
        <li>Two minutes on the clock, and it doesn&apos;t pause.</li>
        <li>Type the answer. A right answer moves you on without pressing anything.</li>
        <li>Stuck? Press Enter to skip. Skips don&apos;t cost points, but they don&apos;t score either.</li>
      </ul>
      <div className={styles.actions}>
        <Button onClick={start}>Start the sprint</Button>
        <Link href="/train" className={styles.back}>All drills</Link>
      </div>
    </div>
  );
}
