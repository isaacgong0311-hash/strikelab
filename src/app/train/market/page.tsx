import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/train/train.module.css";
import { signed } from "@/lib/train/market";
import { parseMarketBeat, trainMetadata } from "@/lib/train/share";
import MarketClient from "./MarketClient";

type Search = Promise<{ beat?: string }>;

const DESCRIPTION =
  "Quote a bid and an ask on the sum of three hidden dice while customers and a better-informed trader take the other side. A free game that teaches expected value and adverse selection.";

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { beat } = await searchParams;
  const edge = parseMarketBeat(beat);
  return trainMetadata({
    path: "/train/market",
    title: edge !== null ? `Beat ${signed(edge)} edge: make a market` : "Make a market: the dice game",
    description: edge !== null ? `A friend made ${signed(edge)} edge. ${DESCRIPTION}` : DESCRIPTION,
    card: edge !== null ? { drill: "market", beat: edge } : { drill: "market" },
  });
}

export default async function MarketPage({ searchParams }: { searchParams: Search }) {
  const { beat } = await searchParams;
  const edge = parseMarketBeat(beat);
  return (
    <div className={styles.page}>
      <div className={styles.narrow}>
        <div className={styles.drillTop}><Link href="/train" className={styles.back}><span aria-hidden="true">←</span> Train</Link></div>
        <header className={styles.drillHead}>
          <p className={styles.kicker}>Make a market</p>
          <h1 className={styles.h1}>Price three dice you can&apos;t see.</h1>
          <p className={styles.lede}>A market maker is paid the spread by customers and loses it to anyone who knows more. This game puts you in that seat, one quote at a time.</p>
        </header>
        <MarketClient challenge={edge !== null ? { beat: edge } : null} />
      </div>
    </div>
  );
}
