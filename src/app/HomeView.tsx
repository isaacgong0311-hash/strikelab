import Link from "next/link";
import Ballpark from "@/components/ballpark/Ballpark";
import LearningNextStep from "@/components/LearningNextStep";
import { MarketTeaser, PuzzleTeaser, SprintTeaser } from "@/components/train/Teasers";
import train from "@/components/train/train.module.css";
import { BETS } from "@/lib/ballpark/game";
import { dayNumberFor } from "@/lib/ballpark/questions";
import { TRACKS } from "@/lib/tracks";
import home from "./home.module.css";

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0);
const GAMES = [
  { href: "/train/sprint?src=home", title: "Mental math sprint", meta: "2 minutes", body: "As many right answers as you can before the clock runs out.", teaser: <SprintTeaser /> },
  { href: "/train/market?src=home", title: "Make a market", meta: "About 5 minutes", body: "Price three hidden dice while a sharper trader hunts for your mistake.", teaser: <MarketTeaser /> },
  { href: "/train/puzzle?src=home", title: "Daily puzzle", meta: "One a day", body: "A harder probability problem, with a hint and a worked solution.", teaser: <PuzzleTeaser /> },
];

/**
 * The homepage is the game: today's first question is on screen before any
 * explanation, with no account. More games, lessons and clubs sit below it.
 */
export default function HomeView() {
  return (
    <div className={home.page}>
      <section className={`${home.wrap} ${home.hero}`} aria-labelledby="home-title">
        <div className={home.intro}>
          <h1 id="home-title" className={home.headline}>How good is your gut?</h1>
          <p className={home.lede}>Five quick guesses a day. Name a number, then bet on how close you are.</p>
          <ul className={home.rules} aria-label="How scoring works">
            {BETS.map((b) => <li key={b.id}><span>{b.label}</span><strong>{b.points}</strong></li>)}
            <li><span>Miss your bet</span><strong>0</strong></li>
          </ul>
          <p className={home.fine}>Free, no account. Everyone gets the same five.</p>
          <LearningNextStep />
        </div>
        <Ballpark serverDay={dayNumberFor(new Date().toISOString().slice(0, 10))} />
      </section>

      <section className={home.band} aria-labelledby="home-games">
        <div className={home.wrap}>
          <h2 id="home-games" className={home.h2}>Got more than two minutes?</h2>
          <ul className={train.drills}>
            {GAMES.map((g) => (
              <li key={g.href} className={train.drill}>
                <div className={train.drillPreview}>{g.teaser}</div>
                <div className={train.drillBody}>
                  <p className={train.drillMeta}>{g.meta}</p>
                  <h3 className={train.h3}><Link href={g.href} className={train.drillLink}>{g.title}</Link></h3>
                  <p className={train.body}>{g.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${home.wrap} ${home.deeper}`} aria-labelledby="home-deeper">
        <div>
          <h2 id="home-deeper" className={home.h2}>This is how traders think.</h2>
          <p className={home.body}>
            Make a fast estimate, decide how sure you are, and size the bet to match. If you like the game, there&apos;s a
            whole field built on it.
          </p>
        </div>
        <ul className={home.doors}>
          <li><Link href="/lessons?src=home">Learn the finance behind it</Link><span>{TOTAL_LESSONS} free lessons, with Python in your browser</span></li>
          <li><Link href="/seasons?src=home">Seasons</Link><span>Timed coding challenges, ranked under a handle</span></li>
          <li><Link href="/clubs?src=home">Bring it to your club or class</Link><span>Free invite link and meeting plans</span></li>
        </ul>
      </section>
      <p className={`${home.wrap} ${home.trust}`}>
        Your Ballpark scores stay on your device. No ads, no data sales. <Link href="/trust">How StrikeLab handles student data</Link>
      </p>
    </div>
  );
}
