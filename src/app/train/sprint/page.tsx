import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/train/train.module.css";
import { parseMode, parseSprintBeat, trainMetadata } from "@/lib/train/share";
import SprintClient from "./SprintClient";

type Search = Promise<{ beat?: string; mode?: string }>;

const DESCRIPTION =
  "Two minutes of arithmetic against the clock: Standard mode, or Trader mode with percentages and decimals. Free, no account, and it shows which kind of question slows you down.";

/** A challenge link ("?beat=34&mode=trader") unfurls as "Beat 34." */
export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { beat, mode } = await searchParams;
  const score = parseSprintBeat(beat);
  const m = parseMode(mode) ?? "standard";
  return trainMetadata({
    path: "/train/sprint",
    title: score ? `Beat ${score}: mental math sprint` : "Mental math sprint",
    description: score ? `A friend got ${score} right in two minutes. ${DESCRIPTION}` : DESCRIPTION,
    card: score ? { drill: "sprint", beat: score, mode: m } : { drill: "sprint" },
  });
}

export default async function SprintPage({ searchParams }: { searchParams: Search }) {
  const { beat, mode } = await searchParams;
  const score = parseSprintBeat(beat);
  const challenge = score ? { beat: score, mode: parseMode(mode) ?? "standard" } : null;
  return (
    <div className={styles.page}>
      <div className={styles.narrow}>
        <div className={styles.drillTop}><Link href="/train" className={styles.back}><span aria-hidden="true">←</span> Train</Link></div>
        <header className={styles.drillHead}>
          <p className={styles.kicker}>Mental math sprint</p>
          <h1 className={styles.h1}>Two minutes. How many can you get?</h1>
          <p className={styles.lede}>Fast, accurate arithmetic frees your head for the actual problem. This drill builds it, and tells you which kind of question costs you the most time.</p>
        </header>
        <SprintClient challenge={challenge} />
      </div>
    </div>
  );
}
