"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { renderAiMarkdown, streamInto } from "./AiMarkdown";
import ai from "./aiText.module.css";
import styles from "./AiTutor.module.css";

/**
 * Conversational AI tutor panel.
 *
 * The previous hint panel was single-shot: asking a follow-up discarded the
 * previous answer and re-asked from scratch, so the tutor could never build on
 * what it had already told you. This keeps a thread and sends it back each
 * turn, which is what makes "no, I meant the other d1" work.
 */

export interface TutorMessage {
  role: "user" | "assistant";
  content: string;
}

/** Prompts that get a stuck student moving without a blank input box. */
const STARTERS = [
  "I'm stuck — what's the next step?",
  "Explain the intuition, not the formula",
  "What's wrong with my code?",
];

export default function AiTutor({
  lessonId,
  code,
  error,
  onClose,
}: {
  lessonId: string;
  code: string;
  error: string;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Keep the newest reply in view as it streams in.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const nextMessages: TutorMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);

    try {
      await streamInto(
        "/api/ai/chat",
        { lessonId, messages: nextMessages, code, error },
        (chunk) =>
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = {
              role: "assistant",
              content: copy[copy.length - 1].content + chunk,
            };
            return copy;
          }),
      );
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: "assistant",
          content: "Couldn't reach the tutor. Check your connection and try again.",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }, [messages, streaming, lessonId, code, error]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter newlines — the convention everywhere else.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <section className={styles.root} aria-labelledby="ai-tutor-title">
      <div className={styles.head}>
        <h3 id="ai-tutor-title" className={styles.title}>
          <span className={ai.dot} aria-hidden="true" />
          AI tutor
        </h3>
        <button type="button" onClick={onClose} className={ai.close} aria-label="Close tutor">
          ✕
        </button>
      </div>

      <div className={styles.thread} ref={scrollRef}>
        {messages.length === 0 ? (
          <div>
            <p className={styles.emptyLead}>
              Ask about this lesson. I can see your code and the error — I&apos;ll give you the
              next step, not the answer.
            </p>
            <div className={styles.starters}>
              {STARTERS.map((s) => (
                <button key={s} type="button" className={styles.starter} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`${styles.msg} ${styles[m.role]}`}>
              {m.role === "assistant" && m.content === "" ? (
                <span className={ai.thinking} aria-label="Thinking">
                  <i /><i /><i />
                </span>
              ) : m.role === "user" ? (
                <p className={ai.p}>{m.content}</p>
              ) : (
                renderAiMarkdown(m.content)
              )}
            </div>
          ))
        )}
      </div>

      <form className={styles.composer} onSubmit={onSubmit}>
        <label htmlFor="ai-tutor-question" className="sl-visually-hidden">Ask the AI tutor a question</label>
        <textarea
          id="ai-tutor-question"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={streaming ? "Replying…" : "Ask a question…"}
          className={styles.input}
          disabled={streaming}
        />
        <button type="submit" className={styles.send} disabled={streaming || !input.trim()}>
          Send
        </button>
      </form>
      <div className="sl-visually-hidden" role="status" aria-live="polite">
        {streaming ? "AI tutor is responding." : messages.at(-1)?.role === "assistant" ? "AI tutor response complete." : ""}
      </div>
    </section>
  );
}
