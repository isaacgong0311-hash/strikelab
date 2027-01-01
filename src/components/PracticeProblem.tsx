"use client";
import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { loadPythonRuntime } from "@/lib/pythonRuntime";
import styles from "./PracticeProblem.module.css";
import ai from "./aiText.module.css";

const MiniEditor = dynamic(() => import("@/components/MiniEditor"), { ssr: false });

interface Problem {
  title: string;
  prompt: string;
  starterCode: string;
  testCode: string;
  solution: string;
}

/**
 * Generate-and-solve extra practice on the current lesson's concept.
 *
 * The curriculum is 23 fixed exercises, so a student who finishes one without
 * it clicking has nowhere to drill. This reuses the Pyodide runtime already
 * loaded on the lesson page, so running a generated exercise costs no extra
 * download.
 *
 * The generated tests are model-written and occasionally wrong, so "Show
 * solution" is always available — being stuck on a bad test with no escape is
 * far worse than seeing an answer early.
 */
export default function PracticeProblem({ lessonId }: { lessonId: string }) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "generating" | "ready" | "running" | "pass" | "fail">("idle");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [showSolution, setShowSolution] = useState(false);

  const generate = useCallback(async () => {
    setStatus("generating");
    setError("");
    setOutput("");
    setShowSolution(false);
    try {
      const res = await fetch("/api/ai/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't generate a problem.");
        setStatus("idle");
        return;
      }
      setProblem(data.problem);
      setCode(data.problem.starterCode);
      setStatus("ready");
    } catch {
      setError("Couldn't reach the generator. Check your connection.");
      setStatus("idle");
    }
  }, [lessonId]);

  const run = useCallback(async () => {
    if (!problem) return;
    setStatus("running");
    setOutput("Running tests…");
    try {
      // Python runs in a worker, so every run is async. Without the awaits a
      // failing solution still printed "All tests passed!".
      const pyodide = await loadPythonRuntime();
      await pyodide.runPython(code);
      await pyodide.runPython(problem.testCode);
      setOutput("All tests passed!");
      setStatus("pass");
    } catch (err: unknown) {
      setOutput(err instanceof Error ? err.message : String(err));
      setStatus("fail");
    }
  }, [problem, code]);

  if (status === "idle") {
    return (
      <div className={styles.cta}>
        <div className={styles.ctaText}>
          <strong>Want another?</strong> Generate a fresh exercise on this concept.
        </div>
        <button type="button" className={styles.btn} onClick={generate}>
          New practice problem
        </button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    );
  }

  if (status === "generating") {
    return (
      <div className={styles.cta} role="status">
        <div className={styles.ctaText}>
          <span className={ai.thinking} aria-label="Generating"><i /><i /><i /></span>
          <span style={{ marginLeft: 10 }}>Writing you a problem…</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <span className={styles.title}>{problem?.title}</span>
        <button type="button" className={styles.again} onClick={generate}>
          Another
        </button>
      </div>

      <p className={styles.prompt}>{problem?.prompt}</p>

      <div className={styles.editor}>
        <MiniEditor value={code} onChange={setCode} ariaLabel={`${problem?.title ?? "Practice problem"} Python editor`} />
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={run} disabled={status === "running"}>
          {status === "running" ? "Running…" : "Run tests"}
        </button>
        <button
          type="button"
          className={styles.ghost}
          onClick={() => setShowSolution((v) => !v)}
        >
          {showSolution ? "Hide solution" : "Show solution"}
        </button>
        {status === "pass" && <span className={styles.pass} role="status">Passed</span>}
      </div>

      {output && (
        <pre className={status === "fail" ? `${styles.output} ${styles.fail}` : styles.output} role={status === "fail" ? "alert" : "status"} aria-live="polite">{output}</pre>
      )}

      {showSolution && (
        <>
          <p className={styles.solutionNote}>
            These problems are generated, so the tests are occasionally wrong. If your answer
            looks right and still fails, it probably is right.
          </p>
          <pre className={styles.output}>{problem?.solution}</pre>
        </>
      )}
    </div>
  );
}
