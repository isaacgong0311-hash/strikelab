import { getImageProps } from "next/image";
import Link from "next/link";
import HomeLabPreview from "@/components/lab/HomeLabPreview";
import LearningNextStep from "@/components/LearningNextStep";
import Reveal, { CountUp } from "@/components/motion/Reveal";
import { MarketTeaser, PuzzleTeaser, SprintTeaser } from "@/components/train/Teasers";
import train from "@/components/train/train.module.css";
import MonteCarloHero from "@/components/visuals/MonteCarloHero";
import { ActionLink, buttonClassName } from "@/components/ui/Action";
import TrackedLink from "@/components/marketing/TrackedLink";
import styles from "@/components/marketing/marketing.module.css";
import home from "./home.module.css";
import { EXAMPLE_CAPSTONES } from "@/lib/demo/exampleCapstones";
import { TRACKS } from "@/lib/tracks";
import { PRACTICE_MINUTES } from "@/lib/seasons/practice";
import { PLANNED_SEASON, seasonPhase, shortSeasonDate } from "@/lib/seasons/planned";
import { PUZZLES } from "@/lib/train/puzzles";

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0);
const seasonDates = `${shortSeasonDate(PLANNED_SEASON.startsOn)} to ${shortSeasonDate(PLANNED_SEASON.endsOn)}`;

/* The practice-round screenshot, captured locally from /seasons/practice with
   a fixed seed (sample numbers only, no account, no personal data). Desktop
   shows the whole workspace; phones get the editor crop so the code stays
   readable at 343px. */
const SHOT_ALT =
  "The practice round workspace with sample numbers S = 51, r = 0.04 and T = 1: forward_price written in Python and the result All 4 checks passed.";
const SHOT_ALT_MOBILE = "The practice round editor: forward_price written in Python, and the result All 4 checks passed.";
const { props: shotDesktop } = getImageProps({
  src: "/home/practice-round.png", width: 2560, height: 1180, alt: SHOT_ALT, sizes: "(max-width: 860px) 100vw, 720px",
});
const { props: shotMobile } = getImageProps({
  src: "/home/practice-round-mobile.png", width: 684, height: 524, alt: SHOT_ALT_MOBILE, sizes: "100vw",
});

const DRILLS = [
  { href: "/train/sprint?src=home-drills", title: "Mental math sprint", meta: "2 minutes", body: "As many right answers as you can before the clock runs out.", teaser: <SprintTeaser /> },
  { href: "/train/market?src=home-drills", title: "Make a market", meta: "About 5 minutes", body: "Quote three hidden dice while a better-informed trader hunts for your mistake.", teaser: <MarketTeaser /> },
  { href: "/train/puzzle?src=home-drills", title: "Daily puzzle", meta: "One a day", body: "Probability and expected value, with a hint and a worked solution.", teaser: <PuzzleTeaser /> },
];

/**
 * The homepage, remodel v3 (2026-11-29). The hero's picture is a live Monte
 * Carlo simulation (the idea the curriculum builds to), then the numbers, the
 * train-compete-prove loop, the daily drills, Market Lab, the real practice
 * workspace, and one door for clubs. Server-rendered and readable without
 * JavaScript; blocks below the fold fade up once, and every animation stops
 * under reduced motion. Every number comes from the curriculum, the puzzle
 * bank or the season constants, never typed by hand.
 */
export default function HomeView() {
  const [capstone] = EXAMPLE_CAPSTONES;
  const phase = seasonPhase(new Date(), PLANNED_SEASON.startsOn, PLANNED_SEASON.endsOn);
  const seasonStatus =
    phase.kind === "upcoming" ? `${PLANNED_SEASON.title} opens in ${phase.days} ${phase.days === 1 ? "day" : "days"}`
    : phase.kind === "live" ? `${PLANNED_SEASON.title} is live, through ${shortSeasonDate(PLANNED_SEASON.endsOn)}`
    : `${PLANNED_SEASON.title} ran ${seasonDates}`;
  const seasonRuns = phase.kind === "ended" ? "ran" : "runs";

  return (
    <div className={styles.page}>
      <section className={home.hero} aria-labelledby="home-title">
        <div className={`${styles.wrap} ${home.heroGrid}`}>
          <div className={home.heroCopy}>
            <p className={home.status}><span className={home.dot} aria-hidden="true" />{seasonStatus} · free for students</p>
            <h1 id="home-title" className={home.headline}>Learn quant finance.<br /><em>Then prove it.</em></h1>
            <p className={home.heroLede}>
              Short lessons and real Python in your browser. Daily drills that train the way traders think. Then free timed
              challenges with numbers only you get, ranked under a handle, and a record you can show.
            </p>
            <div className={home.ctaRow}>
              <TrackedLink href="/seasons/practice?src=home-hero" event="hero_cta" eventProps={{ target: "practice-round" }} className={buttonClassName({ className: home.cta })}>
                Try a practice round
              </TrackedLink>
              <TrackedLink href="/seasons?src=home-hero" event="hero_cta" eventProps={{ target: "season" }} className={buttonClassName({ variant: "secondary", className: home.cta })}>
                Join {PLANNED_SEASON.title}
              </TrackedLink>
            </div>
            <p className={home.heroFine}>
              No installs, no signup to start. New to finance? <Link href="/learn/inv-1.1?src=home-hero" className={styles.textLink}>Start with the first lesson</Link>.
            </p>
            <LearningNextStep />
          </div>
          <MonteCarloHero />
        </div>
      </section>

      {/* ── The numbers, all from the code ─────────────────────── */}
      <section className={home.stats} aria-label="StrikeLab in numbers">
        <dl className={`${styles.wrap} ${home.statsRow}`}>
          <div><dt>Lessons with real Python</dt><dd><CountUp value={TOTAL_LESSONS} /></dd></div>
          <div><dt>Daily puzzles, worked solutions</dt><dd><CountUp value={PUZZLES.length} /></dd></div>
          <div><dt>Drills to train every day</dt><dd><CountUp value={DRILLS.length} /></dd></div>
          <div><dt>Installs needed</dt><dd>0</dd></div>
        </dl>
      </section>

      {/* ── What a student does: train, compete, prove ─────────── */}
      <section className={home.section} aria-labelledby="home-loop">
        <div className={styles.wrap}>
          <Reveal><h2 id="home-loop" className={home.h2}>Train, compete, prove it.</h2></Reveal>
          <Reveal delay={80}>
            <ol className={home.loop}>
              <li className={home.step}>
                <span className={home.stepNum} aria-hidden="true">01</span>
                <h3 className={home.h3}>Train</h3>
                <p className={home.body}>
                  {TOTAL_LESSONS} short lessons. Fill in the missing function, press Run, and tests tell you whether your model is right.
                </p>
                <ul className={home.tracks} aria-label="Tracks">
                  {TRACKS.map((t) => (
                    <li key={t.id}><span>{t.title}</span><span className={home.trackCount}>{t.lessons.length}</span></li>
                  ))}
                </ul>
                <Link href="/lessons?src=home-loop" className={home.more}>Browse the lessons<span aria-hidden="true"> →</span></Link>
              </li>
              <li className={home.step}>
                <span className={home.stepNum} aria-hidden="true">02</span>
                <h3 className={home.h3}>Compete</h3>
                <p className={home.body}>
                  {PLANNED_SEASON.title} {seasonRuns} {seasonDates}: one timed challenge a week, with numbers nobody else gets and
                  the AI tutor off. StrikeLab scores it after you submit, and you&apos;re ranked under a handle.
                </p>
                <Link href="/seasons?src=home-loop" className={home.more}>How seasons work<span aria-hidden="true"> →</span></Link>
              </li>
              <li className={home.step}>
                <span className={home.stepNum} aria-hidden="true">03</span>
                <h3 className={home.h3}>Prove</h3>
                <p className={home.body}>
                  Explain why your code works. Top finishes and capstones are checked in a short live conversation before they
                  count, so your record means something.
                </p>
                <Link href={`/demo/capstone/${capstone.slug}`} className={home.more}>Read an example capstone<span aria-hidden="true"> →</span></Link>
              </li>
            </ol>
          </Reveal>
        </div>
      </section>

      {/* ── Daily drills ──────────────────────────────────────── */}
      <section className={`${home.section} ${home.band}`} aria-labelledby="home-drills">
        <div className={styles.wrap}>
          <Reveal className={home.sectionHead}>
            <div>
              <h2 id="home-drills" className={home.h2}>Warm up like a trader.</h2>
              <p className={home.body}>
                Three short drills on the skills trading desks lean on: quick arithmetic, expected value, and pricing a bet
                when someone might know more than you. No account, a few minutes a day.
              </p>
            </div>
            <Link href="/train?src=home-drills" className={home.more}>All drills<span aria-hidden="true"> →</span></Link>
          </Reveal>
          <Reveal delay={100}>
            <ul className={train.drills}>
              {DRILLS.map((d) => (
                <li key={d.href} className={train.drill}>
                  <div className={train.drillPreview}>{d.teaser}</div>
                  <div className={train.drillBody}>
                    <p className={train.drillMeta}>{d.meta}</p>
                    <h3 className={train.h3}><Link href={d.href} className={train.drillLink}>{d.title}</Link></h3>
                    <p className={train.body}>{d.body}</p>
                    <div className={train.drillFoot}>
                      <span />
                      <span className={train.drillGo} aria-hidden="true">Play <span>→</span></span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ── Market Lab: the model, live ───────────────────────── */}
      <section className={home.section} aria-labelledby="home-lab">
        <div className={`${styles.wrap} ${home.labGrid}`}>
          <Reveal className={home.labCopy}>
            <h2 id="home-lab" className={home.h2}>Change one number. Watch the price move.</h2>
            <p className={home.body}>
              Market Lab is the pricing model with the hood up. Drag volatility, time or the stock price and watch the option
              value answer, then run the experiments that explain why.
            </p>
            <ul className={home.checks}>
              <li>Three guided experiments: volatility, time and direction</li>
              <li>The same model the lessons have you build in Python</li>
              <li>No account, nothing to install</li>
            </ul>
            <Link href="/lab?src=home-lab" className={home.more}>Open Market Lab<span aria-hidden="true"> →</span></Link>
          </Reveal>
          <Reveal delay={120}><HomeLabPreview /></Reveal>
        </div>
      </section>

      {/* ── The practice round: real product UI is the picture ─── */}
      <section className={`${home.section} ${home.sectionTight}`} aria-labelledby="home-practice">
        <div className={styles.wrap}>
          <Reveal className={home.practice}>
            <div className={home.practiceCopy}>
              <h2 id="home-practice" className={home.h2Small}>Try the practice round first</h2>
              <p className={home.body}>
                The same workspace as a season challenge: your own numbers, a {PRACTICE_MINUTES}-minute clock that
                doesn&apos;t pause, and checks you run yourself. Nothing is scored, and no account is needed.
              </p>
              <TrackedLink href="/seasons/practice?src=home-practice" event="hero_cta" eventProps={{ target: "practice-round-shot" }} className={buttonClassName({ variant: "secondary", className: home.ctaInline })}>
                Start the practice round
              </TrackedLink>
            </div>
            <figure className={home.shot}>
              <picture>
                <source media="(max-width: 860px)" srcSet={shotMobile.srcSet} sizes={shotMobile.sizes} width={684} height={524} />
                {/* getImageProps gives next/image's optimized srcSet and the alt; <picture> picks the crop. */}
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <img {...shotDesktop} />
              </picture>
              <figcaption>The practice round, with sample numbers.</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* ── Clubs, and how student data is handled ────────────── */}
      <section className={`${home.section} ${home.band}`} aria-labelledby="home-clubs">
        <div className={`${styles.wrap} ${home.clubs}`}>
          <div>
            <h2 id="home-clubs" className={home.h2Small}>For clubs and teachers</h2>
            <p className={home.body}>
              Bring your club into the season for free: one invite link, a private handle-only board, and a six-week meeting
              plan if you want one.
            </p>
          </div>
          <div className={home.clubActions}>
            <ActionLink href="/pilot?src=home-clubs" className={home.cta}>Set up your club</ActionLink>
            <Link href="/clubs?src=home-clubs" className={home.more}>Bring your club: how it works<span aria-hidden="true"> →</span></Link>
          </div>
        </div>
        <div className={styles.wrap}>
          <p className={home.trust}>
            Built with student privacy in mind: for ages 13 to 18, no ads, no data sales, and boards show a handle, never a
            name. <Link href="/trust" className={styles.textLink}>How StrikeLab handles student data</Link>
          </p>
        </div>
      </section>

      {/* ── Close ─────────────────────────────────────────────── */}
      <section className={`${home.section} ${home.close}`} aria-labelledby="home-cta">
        <div className={`${styles.wrap} ${home.closeRow}`}>
          <h2 id="home-cta" className={home.h2}>Start tonight. It&apos;s free.</h2>
          <div className={home.closeActions}>
            <ActionLink href="/learn/inv-1.1?src=home-cta" className={home.cta}>Start the first lesson</ActionLink>
            <ActionLink href="/seasons?src=home-cta" variant="secondary" className={home.cta}>Join {PLANNED_SEASON.title}</ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
