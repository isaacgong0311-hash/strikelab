import { MAX_LENGTH, check } from "./math";
import { PROMPTS, ROUNDS, pickPrompts, type Prompt } from "./prompts";

/**
 * One room, kept by the host's browser. Nothing is stored on a server: the
 * host's page holds the state below and sends everyone a copy. These functions
 * are plain state in, state out, so the rules can be tested without a network.
 */
export const ROUND_MS = 60_000;
/** Late answers still count for this long, to cover a slow connection. */
export const GRACE_MS = 1_500;
/** Someone we haven't heard from in this long isn't waited for. */
export const AWAY_MS = 12_000;
export const MAX_PLAYERS = 10;
export const IDEA_POINTS = 100;

export interface Player { id: string; name: string }
export type Phase = "lobby" | "play" | "reveal" | "done";
export interface Room {
  host: string;
  players: Player[];
  phase: Phase;
  /** Goes up with every new game, so a late answer can't land in the next one. */
  game: number;
  round: number;
  /** Positions in PROMPTS. */
  prompts: number[];
  /** One entry per finished round: player id to what they wrote. */
  past: Record<string, string>[];
}
export interface HostRoom extends Room {
  /** This round's answers, held back until everyone can see them. */
  now: Record<string, string>;
  endsAt: number;
  seen: Record<string, number>;
  tickedAt: number;
  used: number[];
}
/** What everyone else receives. */
export interface SharedRoom extends Room { answered: string[]; msLeft: number }

export type Message =
  | { t: "hi"; id: string; name: string }
  | { t: "answer"; id: string; game: number; round: number; text: string }
  | { t: "room"; room: SharedRoom };

// ── Codes and names ──────────────────────────────────────────────
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ"; // No vowels, so a code never spells anything.
export const CODE_LENGTH = 5;
export function makeCode(random: () => number): string {
  return Array.from({ length: CODE_LENGTH }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join("");
}
export function parseCode(raw: string | undefined | null): string | null {
  const code = (raw ?? "").toUpperCase().replace(/[^A-Z]/g, "");
  return code.length === CODE_LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}
export const NAME_LENGTH = 14;
export function cleanName(raw: string): string {
  return raw.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} '._-]/gu, "").replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH).trim();
}

// ── Host rules ───────────────────────────────────────────────────
export function openRoom(host: Player, now: number): HostRoom {
  return { host: host.id, players: [host], phase: "lobby", game: 0, round: 0, prompts: [], past: [], now: {}, endsAt: 0, seen: { [host.id]: now }, tickedAt: now, used: [] };
}

export function hello(room: HostRoom, id: string, rawName: string, now: number): HostRoom {
  if (room.players.some((p) => p.id === id)) return { ...room, seen: { ...room.seen, [id]: now } };
  const base = cleanName(rawName);
  if (!base || room.players.length >= MAX_PLAYERS) return room;
  let name = base;
  for (let n = 2; room.players.some((p) => p.name.toLowerCase() === name.toLowerCase()); n++) name = `${base.slice(0, NAME_LENGTH - 3)} ${n}`;
  return { ...room, players: [...room.players, { id, name }], seen: { ...room.seen, [id]: now } };
}

const present = (room: HostRoom, now: number) => room.players.filter((p) => p.id === room.host || now - (room.seen[p.id] ?? 0) <= AWAY_MS);
export const promptOf = (room: Room, round = room.round): Prompt => PROMPTS[room.prompts[round]];

export function start(room: HostRoom, now: number, random: () => number): HostRoom {
  if (room.phase === "play" || room.phase === "reveal" || present(room, now).length < 2) return room;
  const prompts = pickPrompts(random, room.used);
  // Forget the oldest half once most prompts have been used, so long sessions keep rotating.
  const used = [...room.used, ...prompts].slice(-Math.floor(PROMPTS.length / 2));
  return { ...room, phase: "play", game: room.game + 1, round: 0, prompts, used, past: [], now: {}, endsAt: now + ROUND_MS };
}

export function answer(room: HostRoom, m: { id: string; game: number; round: number; text: string }, now: number): HostRoom {
  if (room.phase !== "play" || m.game !== room.game || m.round !== room.round || now > room.endsAt + GRACE_MS) return room;
  if (room.now[m.id] !== undefined || !room.players.some((p) => p.id === m.id)) return room;
  const checked = check(m.text, promptOf(room));
  if (!checked.ok) return room;
  return { ...room, now: { ...room.now, [m.id]: m.text }, seen: { ...room.seen, [m.id]: now } };
}

export function next(room: HostRoom, now: number): HostRoom {
  if (room.phase !== "reveal") return room;
  if (room.round + 1 >= ROUNDS) return { ...room, phase: "done" };
  return { ...room, phase: "play", round: room.round + 1, now: {}, endsAt: now + ROUND_MS };
}

/** Runs a few times a second on the host's page. */
export function tick(room: HostRoom, now: number): HostRoom {
  let r = room;
  // The host's phone was asleep or in another app (often to send the link):
  // give everyone that time back instead of ending the round on them.
  const gap = now - r.tickedAt;
  if (gap > 3_000) {
    r = { ...r, endsAt: r.endsAt + gap, seen: Object.fromEntries(Object.entries(r.seen).map(([id, at]) => [id, at + gap])) };
  }
  r = { ...r, tickedAt: now };
  const here = present(r, now);
  if (r.phase === "lobby" && here.length < r.players.length) r = { ...r, players: here };
  if (r.phase === "play" && (now > r.endsAt + GRACE_MS || here.every((p) => r.now[p.id] !== undefined))) {
    r = { ...r, phase: "reveal", past: [...r.past, r.now], now: {} };
  }
  return r;
}

export function share(room: HostRoom, now: number): SharedRoom {
  const { host, players, phase, game, round, prompts, past } = room;
  return { host, players, phase, game, round, prompts: prompts.slice(0, round + 1), past, answered: Object.keys(room.now), msLeft: phase === "play" ? Math.max(0, room.endsAt - now) : 0 };
}

// ── Scoring ──────────────────────────────────────────────────────
export interface Group { idea: string; points: number; answers: { id: string; text: string }[] }

/** Every idea is worth 100, split evenly between everyone who had it. Rarest first. */
export function groupsOf(prompt: Prompt, answers: Record<string, string>): Group[] {
  const by = new Map<string, Group["answers"]>();
  for (const [id, raw] of Object.entries(answers)) {
    const c = check(raw, prompt);
    if (c.ok) by.set(c.idea, [...(by.get(c.idea) ?? []), { id, text: c.text }]);
  }
  return [...by]
    .map(([idea, list]) => ({ idea, points: Math.round(IDEA_POINTS / list.length), answers: list }))
    .sort((a, b) => b.points - a.points || a.idea.localeCompare(b.idea));
}

export interface Standing extends Player { total: number; last: number; place: number }
export function standings(room: Room): Standing[] {
  const rounds = room.past.map((answers, i) => {
    const pts: Record<string, number> = {};
    for (const g of groupsOf(promptOf(room, i), answers)) for (const a of g.answers) pts[a.id] = g.points;
    return pts;
  });
  const rows = room.players
    .map((p) => ({ ...p, total: rounds.reduce((n, r) => n + (r[p.id] ?? 0), 0), last: rounds.at(-1)?.[p.id] ?? 0 }))
    .sort((a, b) => b.total - a.total);
  return rows.map((r) => ({ ...r, place: 1 + rows.filter((x) => x.total > r.total).length }));
}

// ── Reading messages from the network ────────────────────────────
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{8,40}$/i.test(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e6;
const isAnswers = (v: unknown): v is Record<string, string> =>
  isObj(v) && Object.keys(v).length <= MAX_PLAYERS && Object.entries(v).every(([id, text]) => isId(id) && typeof text === "string" && text.length <= MAX_LENGTH * 2);

/** Anyone with the code can send anything, so every message is checked before use. */
export function readMessage(raw: unknown): Message | null {
  if (!isObj(raw)) return null;
  if (raw.t === "hi") return isId(raw.id) && typeof raw.name === "string" && raw.name.length <= 80 ? { t: "hi", id: raw.id, name: raw.name } : null;
  if (raw.t === "answer") {
    return isId(raw.id) && isCount(raw.game) && isCount(raw.round) && typeof raw.text === "string" && raw.text.length <= MAX_LENGTH * 2
      ? { t: "answer", id: raw.id, game: raw.game, round: raw.round, text: raw.text } : null;
  }
  if (raw.t !== "room" || !isObj(raw.room)) return null;
  const r = raw.room;
  const phase = (["lobby", "play", "reveal", "done"] as const).find((p) => p === r.phase);
  if (!phase || !isId(r.host) || !isCount(r.game) || !isCount(r.round) || r.round >= ROUNDS) return null;
  if (!Array.isArray(r.players) || r.players.length > MAX_PLAYERS || !r.players.every((p) => isObj(p) && isId(p.id) && typeof p.name === "string")) return null;
  if (!Array.isArray(r.prompts) || !r.prompts.every((p) => isCount(p) && p < PROMPTS.length)) return null;
  if (!Array.isArray(r.past) || r.past.length > r.prompts.length || !r.past.every(isAnswers)) return null;
  if (!Array.isArray(r.answered) || !r.answered.every(isId) || typeof r.msLeft !== "number" || !(r.msLeft >= 0 && r.msLeft <= ROUND_MS * 2)) return null;
  if (phase !== "lobby" && r.prompts.length <= r.round) return null;
  if (phase === "reveal" && r.past.length !== r.round + 1) return null;
  return {
    t: "room",
    room: {
      host: r.host, phase, game: r.game, round: r.round, msLeft: r.msLeft,
      players: (r.players as unknown as Player[]).map((p) => ({ id: p.id, name: cleanName(p.name) || "Player" })),
      prompts: r.prompts as number[], past: r.past as Record<string, string>[], answered: r.answered as string[],
    },
  };
}
