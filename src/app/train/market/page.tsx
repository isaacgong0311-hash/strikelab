import Link from "next/link";
import styles from "@/components/train/train.module.css";
import { pageMetadata } from "@/lib/seo";
import MarketClient from "./MarketClient";

export const metadata = pageMetadata({
  path: "/train/market",
  title: "Make a market: the dice game",
  description:
    "Quote a bid and an ask on the sum of three hidden dice while customers and a better-informed trader take the other side. A free game that teaches expected value and adverse selection.",
});

export default function MarketPage() {
  return (
    <div className={styles.page}>
      <div className={styles.narrow}>
        <div className={styles.drillTop}><Link href="/train" className={styles.back}><span aria-hidden="true">←</span> Train</Link></div>
        <header className={styles.drillHead}>
          <p className={styles.kicker}>Make a market</p>
          <h1 className={styles.h1}>Price three dice you can&apos;t see.</h1>
          <p className={styles.lede}>A market maker is paid the spread by customers and loses it to anyone who knows more. This game puts you in that seat, one quote at a time.</p>
        </header>
        <MarketClient />
      </div>
    </div>
  );
}
