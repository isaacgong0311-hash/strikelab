/**
 * StrikeLab Analytics
 * Thin wrapper around @vercel/analytics track() for all custom events.
 *
 * Usage:
 *   import { trackLessonStart } from "@/lib/analytics";
 *   trackLessonStart("lesson-3-black-scholes");
 *
 * All events are no-ops in dev (Vercel Analytics only fires in production).
 */

import { track } from "@vercel/analytics";
import { logActivity } from "./activity/client";
import { getAttribution } from "./attribution";
import { isLearningDestination, readLearningNextStep } from "./learningNextStep";

// ─── Lesson funnel ────────────────────────────────────────────────────────────

/** User clicks into a lesson page */
export function trackLessonStart(lessonId: string) {
  track("lesson_start", { lessonId });
  trackSavedLearningDestination(`/lesson/${lessonId}`);
}

/** User passes the coding exercise unit tests */
export function trackTestsPassed(lessonId: string) {
  track("tests_passed", { lessonId });
  logActivity("lesson");
}

/** User clicks "Next lesson" — lesson fully complete */
export function trackLessonComplete(lessonId: string) {
  track("lesson_complete", { lessonId });
}

/** User answers a quiz question */
export function trackQuizAnswer(lessonId: string, correct: boolean) {
  track("quiz_answer", { lessonId, correct });
}

// ─── Playground ───────────────────────────────────────────────────────────────

/** User clicks Run in the playground */
export function trackPlaygroundRun() {
  track("playground_run");
}

// ─── Conversion funnel ────────────────────────────────────────────────────────

/** User clicks any "Upgrade to Pro" / "Start Free Trial" button */
export function trackUpgradeClick(source: string) {
  track("upgrade_click", { source, ...getAttribution() });
}

/** User clicks "Contact Sales" for the school plan */
export function trackSchoolClick(source: string) {
  track("school_click", { source, ...getAttribution() });
}


// ─── Engagement ───────────────────────────────────────────────────────────────

/** User interacts with the Greek visualizer sliders */
export function trackVisualizerInteraction(param: "S" | "K" | "T" | "r" | "sigma") {
  track("visualizer_interaction", { param });
}

// ─── Train (daily drills) ─────────────────────────────────────────────────────

/** A drill finished: a sprint, a market game, or a puzzle solved. */
export function trackTrainFinish(drill: string, score: number) {
  track("train_finish", { drill, score, ...getAttribution() });
  logActivity(drill.startsWith("sprint") ? "train_sprint" : drill === "market" ? "train_market" : "train_puzzle");
}

// ─── Bite-sized sessions ──────────────────────────────────────────────────────

/** Learner opens a session in the session player */
export function trackSessionStart(sessionId: string) {
  track("session_start", { sessionId, ...getAttribution() });
  trackSavedLearningDestination(`/learn/${sessionId}`);
}

/** Learner checks an answer on a question step */
export function trackStepAnswered(sessionId: string, stepId: string, kind: string, correct: boolean) {
  track("step_answered", { sessionId, stepId, kind, correct });
}

/** Request for help after an incorrect answer; never records the student's answer. */
export function trackMistakeExplanationRequested(sessionId: string, stepId: string) {
  track("mistake_explanation_requested", { sessionId, stepId });
}

/** Learner reaches the session-complete screen */
export function trackSessionComplete(sessionId: string, accuracy: number, durationMs: number) {
  track("session_complete", { sessionId, accuracy, durationSec: Math.round(durationMs / 1000) });
  logActivity("session");
}

// ─── Leader funnel (frontend plan FE-11) ──────────────────────────────────────
//
// Custom events only record on a paid Vercel plan; until then these are
// no-ops in production. The pilot's real funnel numbers come from Postgres
// (scripts/metrics/leader-funnel.sql), not from here. Never put names,
// emails or anything that identifies a student in these properties.

export type MarketingEvent = "hero_cta" | "demo_open" | "pilot_page_view" | "pilot_call_click" | "invite_copied";

// A page's own effects run before the root <Analytics /> sets up window.va,
// so an on-mount event would be dropped. Create the same queue the library
// does; its script drains it when it loads.
function ensureQueue() {
  if (typeof window === "undefined") return;
  const w = window as unknown as { va?: (...params: unknown[]) => void; vaq?: unknown[][] };
  w.va ??= (...params) => {
    (w.vaq ??= []).push(params);
  };
}

export function trackMarketing(event: MarketingEvent, props: Record<string, string> = {}) {
  ensureQueue();
  // Explicit props win over first-touch attribution (e.g. the page-view src).
  track(event, { ...getAttribution(), ...props });
}

// Event counts, not unique learners or a matched learning-outcome cohort.
// No diagnostic answers, scores, run IDs, or student identifiers are sent.
export function trackStartingPoint(
  action: "started" | "completed" | "lesson_click" | "lesson_open",
  destination?: string,
): void {
  if (destination !== undefined && !isLearningDestination(destination)) return;
  try {
    ensureQueue();
    track(`starting_point_${action}`, destination ? { destination } : {});
  } catch {
    // Analytics failures must never stop the check or navigation.
  }
}

function trackSavedLearningDestination(href: string): void {
  if (readLearningNextStep() === href) trackStartingPoint("lesson_open", href);
}

