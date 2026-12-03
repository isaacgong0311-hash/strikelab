import Link from "next/link";
import styles from "@/components/train/train.module.css";
import { pageMetadata } from "@/lib/seo";
import { puzzleNumberFor } from "@/lib/train/puzzles";
import PuzzleClient from "./PuzzleClient";

export const metadata = pageMetadata({
  path: "/train/puzzle",
  title: "Daily quant puzzle",
  description:
    "One probability, expected-value or pricing puzzle a day, the same for everyone, with a hint and a worked solution. Free for high schoolers getting ready for quant.",
});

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
