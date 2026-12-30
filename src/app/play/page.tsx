import type { Metadata } from "next";
import Ballpark from "@/components/ballpark/Ballpark";
import { parseBeat, parseDay } from "@/lib/ballpark/game";
import { dayNumberFor } from "@/lib/ballpark/questions";
import { pageMetadata } from "@/lib/seo";
import styles from "./play.module.css";

type Params = Promise<{ d?: string | string[]; beat?: string | string[] }>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const p = await searchParams;
  const beat = parseBeat(one(p.beat));
  const title = beat === null ? "Ballpark: five quick guesses a day" : `Can you beat ${beat}?`;
  const base = pageMetadata({ path: "/play", title, description: "Five quick number guesses, the same for everyone each day. Guess, then bet on how close you are. Free, no account." });
  const image = `/api/og/ballpark${beat === null ? "" : `?beat=${beat}`}`;
  return { ...base, openGraph: { ...base.openGraph, images: [{ url: image, width: 1200, height: 630, alt: title }] }, twitter: { ...base.twitter, images: [image] } };
}

export default async function PlayPage({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const requested = parseDay(one(p.d));
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Ballpark</h1>
      <p className={styles.lede}>Five guesses. Bet on how close you are.</p>
      <Ballpark key={requested ?? "today"} serverDay={dayNumberFor(new Date().toISOString().slice(0, 10))} requested={requested} beat={parseBeat(one(p.beat))} />
    </div>
  );
}
