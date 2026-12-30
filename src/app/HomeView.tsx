import Link from "next/link";
import TestReview from "@/components/amc8/TestReview";
import LearningNextStep from "@/components/LearningNextStep";
import { MarketTeaser, PuzzleTeaser, SprintTeaser } from "@/components/train/Teasers";
import train from "@/components/train/train.module.css";
import { TEST_WINDOW } from "@/lib/amc8/review";
import { TRACKS } from "@/lib/tracks";
import home from "./home.module.css";

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0);
const GAMES = [
  { href: "/train/sprint?src=home", title: "Mental math sprint", meta: "2 minutes", body: "As many right answers as you can before the clock runs out.", teaser: <SprintTeaser /> },
  { href: "/train/market?src=home", title: "Make a market", meta: "About 5 minutes", body: "Price three hidden dice while a sharper trader hunts for your mistake.", teaser: <MarketTeaser /> },
  { href: "/train/puzzle?src=home", title: "Daily puzzle", meta: "One a day", body: "A harder probability problem, with a hint and a worked solution.", teaser: <PuzzleTeaser /> },
];

/**
 * The homepage is the tool: a student who just took an AMC 8 practice test can
 * mark their misses before reading anything. Games, lessons and clubs sit below.
 */
export default function HomeView() {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className={home.page}>
      <section className={`${home.wrap} ${home.hero}`} aria-labelledby="home-title">
        <div className={home.intro}>
          <h1 id="home-title" className={home.headline}>Where did your points go?</h1>
          <p className={home.lede}>Just took an AMC 8 practice test? Sort your misses and get a study plan up to test day.</p>
          <ul className={home.rules} aria-label="What you get">
            <li><span>The points you already knew how to get</span></li>
            <li><span>The topics to learn first</span></li>
            <li><span>A dated plan, ending the day before</span></li>
          </ul>
          <p className={home.fine}>
            Free, no account.{today <= TEST_WINDOW.last ? " This year's AMC 8 is January 21 to 27." : ""}
          </p>
          <LearningNextStep />
        </div>
        <TestReview />
      </section>

      <section className={home.band} aria-labelledby="home-games">
        <div className={home.wrap}>
          <h2 id="home-games" className={home.h2}>Keep your mental math sharp</h2>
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
          <h2 id="home-deeper" className={home.h2}>More from StrikeLab</h2>
          <p className={home.body}>
            Free games, lessons and challenges for students who like hard problems.
          </p>
        </div>
        <ul className={home.doors}>
          <li><Link href="/play">Ballpark</Link><span>Five quick number guesses a day, and a score to send a friend</span></li>
          <li><Link href="/lessons?src=home">Quant finance lessons</Link><span>{TOTAL_LESSONS} free lessons, with Python in your browser</span></li>
          <li><Link href="/seasons?src=home">Seasons</Link><span>Timed coding challenges, ranked under a handle</span></li>
          <li><Link href="/clubs?src=home">Bring it to your club or class</Link><span>Free invite link and meeting plans</span></li>
        </ul>
      </section>
      <p className={`${home.wrap} ${home.trust}`}>
        Your test review and game scores stay on your device. No ads, no data sales. StrikeLab isn&apos;t affiliated with the MAA, which runs the AMC 8. <Link href="/trust">How StrikeLab handles student data</Link>
      </p>
    </div>
  );
}
