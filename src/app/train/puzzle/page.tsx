import Link from "next/link";
import styles from "@/components/train/train.module.css";
import type { Metadata } from "next";
import { puzzleByNumber, puzzleNumberFor } from "@/lib/train/puzzles";
import { parsePuzzleNumber, trainMetadata } from "@/lib/train/share";
import PuzzleClient from "./PuzzleClient";

const DESCRIPTION =
  "One probability, expected-value or pricing puzzle a day, the same for everyone, with a hint and a worked solution. Free for high schoolers getting ready for quant.";

/** A shared "?n=11" link unfurls with that puzzle's title and topic (never the answer). */
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ n?: string }> }): Promise<Metadata> {
  const { n } = await searchParams;
  const num = parsePuzzleNumber(n);
  const serverToday = puzzleNumberFor(new Date().toISOString().slice(0, 10));
  if (num && num <= serverToday + 1) {
    const p = puzzleByNumber(num);
    return trainMetadata({ path: "/train/puzzle", title: `Daily puzzle #${num}: ${p.title}`, description: DESCRIPTION, card: { drill: "puzzle", n: num } });
  }
  return trainMetadata({ path: "/train/puzzle", title: "Daily quant puzzle", description: DESCRIPTION, card: { drill: "puzzle" } });
}

export default async function PuzzlePage({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const { n } = await searchParams;
  const parsed = n && /^\d{1,4}$/.test(n) ? Number(n) : null;
  // UTC "today" for the first render; the client switches to the visitor's own day.
  const serverToday = puzzleNumberFor(new Date().toISOString().slice(0, 10));
  return (
    <div className={styles.page}>
      <div className={styles.narrow}>
        <div className={styles.drillTop}><Link href="/train" className={styles.back}><span aria-hidden="true">←</span> Train</Link></div>
        <PuzzleClient requested={parsed} serverToday={serverToday} />
      </div>
    </div>
  );
}
