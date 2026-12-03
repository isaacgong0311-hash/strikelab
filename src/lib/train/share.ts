import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { signed } from "./market";
import type { SprintMode } from "./mentalMath";
import { puzzleByNumber } from "./puzzles";

/**
 * Share and challenge links for the drills. A challenge is just a score in the
 * URL ("beat 34"), so a friend can open it with no account, and the link
 * unfurls into a card in Discord, iMessage or Instagram DMs. Nothing in a
 * link identifies who sent it.
 */

export type TrainCard =
  | { drill: "hub" }
  | { drill: "sprint"; beat?: number; mode?: SprintMode }
  | { drill: "market"; beat?: number }
  | { drill: "puzzle"; n?: number };

export function parseSprintBeat(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 300 ? n : null;
}

export function parseMarketBeat(raw: string | undefined): number | null {
  if (!raw || !/^-?\d{1,2}(\.\d)?$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isFinite(n) && Math.abs(n) <= 60 ? n : null;
}

export function parseMode(raw: string | undefined): SprintMode | null {
  return raw === "standard" || raw === "trader" ? raw : null;
}

export function parsePuzzleNumber(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,4}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 ? n : null;
}

/** Path of the share card image for a card. */
export function cardImagePath(card: TrainCard): string {
  const q = new URLSearchParams({ d: card.drill });
  if (card.drill === "sprint" && card.beat !== undefined) q.set("beat", String(card.beat));
  if (card.drill === "sprint" && card.mode) q.set("mode", card.mode);
  if (card.drill === "market" && card.beat !== undefined) q.set("beat", String(card.beat));
  if (card.drill === "puzzle" && card.n !== undefined) q.set("n", String(card.n));
  return `/api/og/train?${q.toString()}`;
}

/** pageMetadata plus the drill's share card. */
export function trainMetadata(opts: { path: string; title: string; description: string; card: TrainCard }): Metadata {
  const base = pageMetadata(opts);
  const image = { url: cardImagePath(opts.card), width: 1200, height: 630, alt: opts.title };
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, card: "summary_large_image", images: [image.url] },
  };
}

export function sprintChallengeUrl(score: number, mode: SprintMode): string {
  return `${SITE_URL}/train/sprint?beat=${score}&mode=${mode}&src=challenge`;
}

export function marketChallengeUrl(edge: number): string {
  return `${SITE_URL}/train/market?beat=${Math.round(edge * 10) / 10}&src=challenge`;
}

/**
 * Spoiler-free puzzle result, Wordle-style: the puzzle number, topic, how it
 * went and the streak, never the answer.
 */
export function puzzleShareText(opts: { n: number; tries: number; hinted: boolean; streak: number }): string {
  const p = puzzleByNumber(opts.n);
  const how = opts.tries === 1 ? "Solved first try" : `Solved in ${opts.tries} tries`;
  const lines = [
    `StrikeLab Daily #${opts.n} · ${p.topic}`,
    `${how}${opts.hinted ? ", with a hint" : ", no hint"}${opts.streak > 1 ? ` · ${opts.streak}-day streak` : ""}`,
  ];
  return lines.join("\n");
}

export function puzzleShareUrl(n: number): string {
  return `${SITE_URL}/train/puzzle?n=${n}&src=share`;
}

export function sprintShareText(score: number, modeLabel: string): string {
  return `I got ${score} right in StrikeLab's 2-minute mental math sprint (${modeLabel} mode). Beat it:`;
}

export function marketShareText(edge: number): string {
  return `I made ${signed(Math.round(edge * 10) / 10)} edge quoting three hidden dice on StrikeLab. Make a better market:`;
}
