"use client";
import { useState } from "react";
import type { QuizQuestion } from "@/lib/quizzes";
import { trackQuizAnswer } from "@/lib/analytics";
import styles from "./Checkpoint.module.css";

const LETTERS = ["A", "B", "C", "D"] as const;

/**
 * A single quiz question placed inline, mid-lesson.
 *
 * The questions used to sit in one block at the very end, which meant you
 * could read 20 minutes of prose without once being asked to retrieve any of
 * it — and by the time you were asked, the early material was long gone.
 * Interleaving turns each one into a retrieval checkpoint at the moment the
 * relevant section is still fresh.
 */
export default function Checkpoint({
  question,
  lessonId,
  index,
  onAnswered,
}: {
  question: QuizQuestion;
  lessonId: string;
  index: number;
  /** Fires once, the first time this checkpoint is answered — lets the
   *  lesson page track when every question on the page has been seen. */
  onAnswered?: () => void;
}) {
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = chosen !== null;
  const isCorrect = chosen === question.correct;

  function choose(optIdx: number) {
    if (answered) return;
    trackQuizAnswer(lessonId, optIdx === question.correct);
    setChosen(optIdx);
    onAnswered?.();
  }

  return (
    <aside className={`${styles.root}${answered ? ` ${isCorrect ? styles.correct : styles.wrong}` : ""}`} aria-label={`Checkpoint ${index}`}>
      <div className={styles.head}>
        <span className={styles.label}>Checkpoint {index}</span>
        {answered && (
          <span className={styles.verdict} role="status">{isCorrect ? "Correct" : "Not quite"}</span>
        )}
      </div>

      <fieldset className={styles.fieldset}>
      <legend className={styles.question}>{question.question}</legend>
      <div className={styles.options}>
        {question.options.map((opt, i) => {
          let cls = styles.opt;
          if (answered) {
            if (i === question.correct) cls += ` ${styles.isCorrect}`;
            else if (i === chosen) cls += ` ${styles.isWrong}`;
            else cls += ` ${styles.isDim}`;
          }
          return (
            <button key={i} type="button" className={cls} onClick={() => choose(i)} disabled={answered} aria-label={`${LETTERS[i]}. ${opt}`}>
              <span className={styles.letter}>{LETTERS[i]}</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
      </fieldset>

      {answered && <p className={styles.explain} role="status" aria-live="polite">{isCorrect ? "Correct. " : "Not quite. "}{question.explanation}</p>}
    </aside>
  );
}
