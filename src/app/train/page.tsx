import Link from "next/link";
import { ActionLink } from "@/components/ui/Action";
import { MarketTeaser, PuzzleTeaser, SprintTeaser } from "@/components/train/Teasers";
import styles from "@/components/train/train.module.css";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";
import { trainMetadata } from "@/lib/train/share";
import { PUZZLES } from "@/lib/train/puzzles";
import { MARKET_ROUNDS } from "@/lib/train/market";
import { PLANNED_SEASON } from "@/lib/seasons/planned";
import { DrillBest, TrainStatus } from "./TrainStatus";

export const metadata = trainMetadata({
  card: { drill: "hub" },
  path: "/train",
  title: "Train: daily quant drills",
  description:
    "Free daily drills for high schoolers who want to think like a trader: a two-minute mental math sprint, a dice market-making game, and a probability puzzle with a worked solution every day.",
});

/** Jane Street's own page on trading interviews, read 2026-11-29. */
const JANE_STREET = "https://www.janestreet.com/trading-interviews";

const DRILLS = [
  {
    href: "/train/sprint",
    title: "Mental math sprint",
    meta: "2 minutes",
    body: "As many right answers as you can before the clock runs out. Standard mode, or Trader mode with percentages and decimals.",
    teaser: <SprintTeaser />,
    best: <DrillBest drill="sprint-standard" />,
  },
  {
    href: "/train/market",
    title: "Make a market",
    meta: `${MARKET_ROUNDS} rounds, about 5 minutes`,
    body: "Quote a bid and an ask on three hidden dice while a trader who has seen more than you looks for a mistake.",
    teaser: <MarketTeaser />,
    best: <DrillBest drill="market" label="Best edge" />,
  },
  {
    href: "/train/puzzle",
    title: "Daily puzzle",
    meta: "One a day, same for everyone",
    body: "A probability, expected-value or pricing problem, with a hint if you want one and a worked solution after.",
    teaser: <PuzzleTeaser />,
    best: <DrillBest drill="puzzles" />,
  },
];

export default function TrainPage() {
  return (
    <div className={styles.page}>
      <JsonLd data={breadcrumbJsonLd([{ name: "Train", path: "/train" }])} />
      <section className={styles.hubHero} aria-labelledby="train-title">
        <div className={`${styles.wrap} ${styles.hubHeroGrid}`}>
          <div>
            <p className={styles.kicker}>Train</p>
            <h1 id="train-title" className={styles.h1}>Think like a trader, a few minutes a day.</h1>
            <p className={styles.lede}>
              Three short drills built on the skills a trading desk leans on: quick arithmetic, expected value, and pricing a
              bet when the person across from you might know more. Free, no account, and your scores stay on your device.
            </p>
          </div>
          <TrainStatus />
        </div>
      </section>

      <section className={styles.wrap} aria-label="Drills">
        <ul className={styles.drills}>
          {DRILLS.map((d) => (
            <li key={d.href} className={styles.drill}>
              <div className={styles.drillPreview}>{d.teaser}</div>
              <div className={styles.drillBody}>
                <p className={styles.drillMeta}>{d.meta}</p>
                <h2 className={styles.h3}><Link href={d.href} className={styles.drillLink}>{d.title}</Link></h2>
                <p className={styles.body}>{d.body}</p>
                <div className={styles.drillFoot}>
                  {d.best}
                  <span className={styles.drillGo} aria-hidden="true">Play <span>→</span></span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className={styles.why}>
          <h2 className={styles.h2}>Why these three</h2>
          <ol className={styles.whyGrid}>
            <li>
              <span className={styles.whyNum}>01</span>
              <h3 className={styles.h3}>You don&apos;t need finance yet</h3>
              <p className={styles.body}>
                Jane Street says its trading interview &ldquo;won&apos;t require previous knowledge of finance,&rdquo; and lists
                probability and statistics among what its final round covers.{" "}
                <a href={JANE_STREET} className={styles.textLink} rel="noopener noreferrer" target="_blank">Read their page</a>.
              </p>
            </li>
            <li>
              <span className={styles.whyNum}>02</span>
              <h3 className={styles.h3}>Expected value is the whole game</h3>
              <p className={styles.body}>
                Every quote in the dice market and most of the {PUZZLES.length} puzzles come down to one question: what is this
                worth on average? Practise it until it is automatic.
              </p>
            </li>
            <li>
              <span className={styles.whyNum}>03</span>
              <h3 className={styles.h3}>The trades you get aren&apos;t random</h3>
              <p className={styles.body}>
                In the market game, the trader who knows more only trades when you&apos;re wrong. Learning to feel that, called
                adverse selection, is the core of market making.
              </p>
            </li>
          </ol>
        </div>

        <div className={styles.why}>
          <h2 className={styles.h2}>Then use it for real</h2>
          <p className={styles.lede}>
            Drills sharpen the thinking. {PLANNED_SEASON.title} puts it to work: one timed Python challenge a week with numbers
            nobody else gets, ranked under a handle.
          </p>
          <div className={styles.actions}>
            <ActionLink href="/seasons?src=train">See {PLANNED_SEASON.title}</ActionLink>
            <ActionLink href="/lessons?src=train" variant="secondary">Browse the lessons</ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
