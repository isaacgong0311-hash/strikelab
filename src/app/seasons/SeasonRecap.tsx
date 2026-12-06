import Link from "next/link";
import { BOARD_LIMIT, type SeasonRecap as Recap } from "@/lib/seasons/finale";
import styles from "./finale.module.css";

function points(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function resultLabel(week: Recap["weeks"][number], perChallengeMax: number): string {
  switch (week.outcome) {
    case "scored": return week.score === null ? "Scored" : `${points(week.score)} / ${perChallengeMax}`;
    case "checking": return "Still being checked";
    case "missed": return "Not submitted";
  }
}

/** One signed-in student's season, shown on /seasons once the last week has closed. */
export default function SeasonRecap({ title, recap, perChallengeMax }: { title: string; recap: Recap; perChallengeMax: number }) {
  return (
    <div>
      <p className={styles.eyebrow}>{title} is over</p>
      <h2 id="season-recap" className={styles.h2}>Your {title}</h2>
      {recap.played ? (
        <>
          <dl className={styles.stats} aria-label={`Your ${title} totals`}>
            <div className={styles.stat}>
              <dt>Challenges scored</dt>
              <dd>{recap.scored}<span className={styles.of}> of {recap.weeks.length}</span></dd>
            </div>
            <div className={styles.stat}>
              <dt>Season points</dt>
              <dd>{points(recap.points)}<span className={styles.of}> / {recap.max}</span></dd>
            </div>
            <div className={styles.stat}>
              <dt>Final rank</dt>
              <dd>
                {recap.rank === null
                  ? <span className={styles.of}>{recap.ranked === null && recap.scored > 0 ? `Outside the top ${BOARD_LIMIT}` : "Unranked"}</span>
                  : <>#{recap.rank}{recap.ranked !== null && <span className={styles.of}> of {recap.ranked}</span>}</>}
              </dd>
            </div>
          </dl>
          <ol className={styles.weeks} aria-label="Week by week">
            {recap.weeks.map((week) => (
              <li key={week.week} className={styles.week}>
                <span><span className={styles.weekLabel}>Week {week.week} · </span><span className={styles.weekName}>{week.title}</span></span>
                <span className={styles.result} data-outcome={week.outcome}>{resultLabel(week, perChallengeMax)}</span>
              </li>
            ))}
          </ol>
          {recap.pending && (
            <p className={styles.note}>Work that&apos;s still being checked can change your points and rank when its official score is posted.</p>
          )}
          {recap.rank === null && !recap.pending && (
            <p className={styles.note}>
              {recap.ranked === null ? `The board lists the top ${BOARD_LIMIT} players. ` : ""}Only officially scored work goes on the board, and only under a handle.
            </p>
          )}
        </>
      ) : (
        <p className={styles.note}>
          You didn&apos;t submit a challenge this season. The practice round is still open, and the next season starts everyone at zero.
        </p>
      )}
      <Link href={recap.played ? "/record" : "/seasons/practice"} className={styles.link}>
        {recap.played ? "See your record →" : "Try the practice round →"}
      </Link>
    </div>
  );
}
