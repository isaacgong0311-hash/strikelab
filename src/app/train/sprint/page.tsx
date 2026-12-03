import Link from "next/link";
import styles from "@/components/train/train.module.css";
import { pageMetadata } from "@/lib/seo";
import SprintClient from "./SprintClient";

export const metadata = pageMetadata({
  path: "/train/sprint",
  title: "Mental math sprint",
  description:
    "Two minutes of arithmetic against the clock: Standard mode, or Trader mode with percentages and decimals. Free, no account, and it shows which kind of question slows you down.",
});

export default function SprintPage() {
  return (
    <div className={styles.page}>
      <div className={styles.narrow}>
        <div className={styles.drillTop}><Link href="/train" className={styles.back}><span aria-hidden="true">←</span> Train</Link></div>
        <header className={styles.drillHead}>
          <p className={styles.kicker}>Mental math sprint</p>
          <h1 className={styles.h1}>Two minutes. How many can you get?</h1>
          <p className={styles.lede}>Fast, accurate arithmetic frees your head for the actual problem. This drill builds it, and tells you which kind of question costs you the most time.</p>
        </header>
        <SprintClient />
      </div>
    </div>
  );
}
