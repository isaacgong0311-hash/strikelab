"use client";

import { useCallback, useEffect, useState } from "react";
import { localDateKey } from "@/lib/progress/streak";
import {
  EMPTY_TRAIN,
  applyDrillScore,
  applyPuzzleSolve,
  readTrain,
  trainStreak,
  writeTrain,
  type DrillId,
  type TrainState,
} from "@/lib/train/storage";

/** Device-local drill state. Empty until mounted, so server and client agree. */
export function useTrain() {
  const [state, setState] = useState<TrainState>(EMPTY_TRAIN);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setState(readTrain());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const recordDrill = useCallback((drill: DrillId, score: number): boolean => {
    const today = localDateKey(new Date());
    const { state: next, newBest } = applyDrillScore(readTrain(), drill, score, today);
    writeTrain(next);
    setState(next);
    return newBest;
  }, []);

  const recordPuzzle = useCallback((puzzleId: string) => {
    const next = applyPuzzleSolve(readTrain(), puzzleId, localDateKey(new Date()));
    writeTrain(next);
    setState(next);
  }, []);

  const streak = hydrated ? trainStreak(state.days, localDateKey(new Date())) : 0;

  return { state, hydrated, streak, recordDrill, recordPuzzle };
}

/** True when the visitor (or their StrikeLab setting) asked for less motion. */
export function prefersReducedMotion(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.motion === "reduce";
}

/** Copies text, falling back quietly where the clipboard isn't available. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the phone's share sheet when there is one (iMessage, Discord,
 * Instagram), else copies the text and link. Cancelling the sheet isn't an
 * error.
 */
export async function shareLink(text: string, url: string): Promise<"shared" | "copied" | "failed"> {
  const nav = typeof navigator === "undefined" ? null : navigator;
  const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  if (nav && typeof nav.share === "function" && coarse) {
    try {
      await nav.share({ text, url });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "failed";
    }
  }
  return (await copyText(`${text}\n${url}`)) ? "copied" : "failed";
}
