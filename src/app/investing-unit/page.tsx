import Link from "next/link";
import Faq from "@/components/marketing/Faq";
import { ActionLink } from "@/components/ui/Action";
import styles from "@/components/marketing/marketing.module.css";
import unit from "./investingUnit.module.css";
import PrintUnitButton from "./PrintUnitButton";
import { pageMetadata } from "@/lib/seo";
import {
  EXTENSION_LESSON_IDS,
  INVESTING_UNIT,
  OPTION_LETTERS,
  PERIOD_PLAN,
  STANDARDS,
  STANDARDS_SOURCE,
  activityHref,
  exitTicket,
  resolveLesson,
} from "@/lib/teach/investingUnit";

export const metadata = pageMetadata({
  path: "/investing-unit",
  title: "A seven-day investing unit for personal finance classes",
  description:
    "Seven 50-minute class periods on stocks, trading costs, risk, compounding, bonds, retirement accounts and investing mistakes. Free lessons, hands-on calculators, exit tickets and answer keys. No student accounts needed.",
});

const ROOT_ID = "investing-unit";

const FACTS = [
  "Seven 50-minute periods",
  "No student accounts needed",
  "Exit tickets with answer keys",
  "Mapped to the 2021 national standards",
  "Free",
];

const BLOCKS = [
  ["Warm-up", PERIOD_PLAN.warmup, "One question on the board to get students talking."],
  ["Read together", PERIOD_PLAN.read, "Project the lesson, or have students read it on their own devices."],
  ["Hands-on activity", PERIOD_PLAN.activity, "Students set the lesson's calculator to given numbers and explain what changed."],
  ["Exit ticket", PERIOD_PLAN.exitTicket, "Multiple-choice questions from the lesson's knowledge check. Students saw them while reading, so this checks what stuck."],
] as const;

const FAQS = [
  {
    q: "Do students need accounts?",
    a: "No. Every lesson and calculator works without signing in, on a laptop or Chromebook with a modern browser. If you want to see who finished each lesson, set up a free class and have students join with one link.",
  },
  {
    q: "Does this replace my personal finance curriculum?",
    a: "No. It's one unit you can drop into the investing part of the course you already teach. Use all seven days, or pick the ones you need.",
  },
  {
    q: "Do I need to know how to code or trade?",
    a: "No. These lessons have no coding, and the calculators do the arithmetic. Day 3's lesson shows the formulas for volatility; you can skip them and keep the ideas. Each answer key explains the answer in plain words.",
  },
  {
    q: "Can I print it?",
    a: "Yes. The print button gives you a teacher copy with every answer key open. On screen, the keys stay closed so you can project the page.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. The lessons, the calculators, the unit and the class tools are free.",
  },
];

export default function InvestingUnitPage() {
  return (
    <div className={`${styles.page} ${unit.root}`} id={ROOT_ID}>
      <section className={unit.hero}>
        <div className={styles.wrap}>
          <p className={styles.kicker}>For personal finance teachers</p>
          <h1 className={styles.h1}>A seven-day investing unit, ready to teach.</h1>
          <p className={styles.lede}>
            Seven class periods on stocks, trading costs, risk, compounding, bonds, retirement accounts and the mistakes
            that cost the most. Each day has a goal, a warm-up, one short lesson, a discussion question, a hands-on
            calculator activity and an exit ticket. The activity and the exit ticket come with answer keys. The lessons
            are StrikeLab&apos;s free Investing Fundamentals track.
          </p>
          <div className={unit.ctas}>
            <PrintUnitButton rootId={ROOT_ID} />
            <ActionLink href="/lesson/inv-1" variant="secondary">Open Day 1&apos;s lesson</ActionLink>
          </div>
          <ul className={unit.facts} aria-label="At a glance">
            {FACTS.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="unit-week">
        <div className={styles.wrap}>
          <h2 id="unit-week" className={styles.h2}>The week at a glance</h2>
          <div className={unit.tableWrap}>
            <table className={unit.table}>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Topic</th>
                  <th scope="col">Lessons</th>
                  <th scope="col">Standards</th>
                </tr>
              </thead>
              <tbody>
                {INVESTING_UNIT.map((d) => (
                  <tr key={d.day}>
                    <td className={unit.num}>{d.day}</td>
                    <th scope="row"><a href={`#day-${d.day}`}>{d.title}</a></th>
                    <td>{d.lessonIds.map((id) => resolveLesson(id).title).join(", ")}</td>
                    <td className={unit.codes}>{d.standards.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className={`${styles.h3} ${unit.blocksTitle}`}>Every period runs the same way</h3>
          <ol className={unit.blocks}>
            {BLOCKS.map(([title, minutes, body]) => (
              <li key={title}>
                <span className={unit.minutes}>{minutes} min</span>
                <h4 className={unit.blockTitle}>{title}</h4>
                <p className={styles.body}>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {INVESTING_UNIT.map((d) => {
        const lessons = d.lessonIds.map(resolveLesson);
        const ticket = exitTicket(d);
        return (
          <section key={d.day} id={`day-${d.day}`} className={`${styles.section} ${unit.day}`} aria-labelledby={`day-${d.day}-title`}>
            <div className={styles.wrap}>
              <p className={unit.dayLabel}>Day {d.day}</p>
              <h2 id={`day-${d.day}-title`} className={styles.h2}>{d.title}</h2>
              <p className={styles.lede}><strong>Students will</strong> {d.goal.charAt(0).toLowerCase() + d.goal.slice(1)}</p>

              <dl className={unit.meta}>
                <div>
                  <dt>Lessons</dt>
                  <dd>
                    <ul className={unit.inline}>
                      {lessons.map((l) => (
                        <li key={l.id}><Link href={l.href} className={styles.textLink}>{l.title}</Link> <span className={unit.subtle}>({l.duration})</span></li>
                      ))}
                    </ul>
                  </dd>
                </div>
                <div>
                  <dt>Standards</dt>
                  <dd>
                    <ul className={unit.standards}>
                      {d.standards.map((code) => (
                        <li key={code}><span className={unit.code}>Investing {code}</span> {STANDARDS[code]}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>

              <div className={unit.steps}>
                <div className={unit.step}>
                  <h3 className={unit.stepTitle}>Warm-up <span className={unit.subtle}>{PERIOD_PLAN.warmup} min</span></h3>
                  <p className={styles.body}>{d.warmup}</p>
                </div>

                <div className={unit.step}>
                  <h3 className={unit.stepTitle}>Read together <span className={unit.subtle}>{PERIOD_PLAN.read} min</span></h3>
                  <p className={styles.body}>
                    Read{" "}
                    {lessons.map((l) => (
                      <Link key={l.id} href={l.href} className={styles.textLink}>{l.title}</Link>
                    ))}. Pause on each heading and ask one student to say it back in their own words. Then: {d.discuss}
                  </p>
                </div>

                <div className={unit.step}>
                  <h3 className={unit.stepTitle}>Hands-on activity <span className={unit.subtle}>{PERIOD_PLAN.activity} min</span></h3>
                  <p className={styles.body}>
                    Open the <Link href={activityHref(d.activity)} className={styles.textLink}>{d.activity.sandboxTitle} calculator</Link> in{" "}
                    {resolveLesson(d.activity.lessonId).title}.
                  </p>
                  <ol className={unit.list}>
                    {d.activity.steps.map((s) => <li key={s}>{s}</li>)}
                  </ol>
                  <p className={styles.body}><strong>Ask:</strong> {d.activity.question}</p>
                  <details className={unit.key}>
                    <summary>Answer key<span className="sr-only"> for the Day {d.day} activity</span></summary>
                    <p>{d.activity.answer}</p>
                  </details>
                </div>

                <div className={unit.step}>
                  <h3 className={unit.stepTitle}>Exit ticket <span className={unit.subtle}>{PERIOD_PLAN.exitTicket} min</span></h3>
                  <ol className={unit.ticket}>
                    {ticket.map((q) => (
                      <li key={q.question}>
                        <p className={unit.question}>{q.question}</p>
                        <ol className={unit.options}>
                          {q.options.map((o, i) => (
                            <li key={o}><span className={unit.letter}>{OPTION_LETTERS[i]}</span> {o}</li>
                          ))}
                        </ol>
                      </li>
                    ))}
                  </ol>
                  <details className={unit.key}>
                    <summary>Answer key<span className="sr-only"> for the Day {d.day} exit ticket</span></summary>
                    <ol className={unit.answers}>
                      {ticket.map((q) => (
                        <li key={q.question}>
                          <strong>{OPTION_LETTERS[q.correct]}.</strong> {q.explanation}
                        </li>
                      ))}
                    </ol>
                  </details>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="unit-more">
        <div className={styles.wrap}>
          <h2 id="unit-more" className={styles.h2}>For an honors section or a club</h2>
          <p className={styles.lede}>
            Two more lessons in the same track go deeper: reading a company&apos;s statements and working out what it&apos;s worth.
          </p>
          <ul className={unit.extension}>
            {EXTENSION_LESSON_IDS.map((id) => {
              const l = resolveLesson(id);
              return <li key={id}><Link href={l.href} className={styles.textLink}>{l.title}</Link> <span className={unit.subtle}>({l.duration})</span></li>;
            })}
          </ul>
          <p className={styles.body}>
            Students who want more can go on to <Link href="/lab" className={styles.textLink}>Market Lab</Link> or the{" "}
            <Link href="/clubs" className={styles.textLink}>club seasons</Link>, where they solve timed challenges in Python.
          </p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="unit-track">
        <div className={styles.wrap}>
          <h2 id="unit-track" className={styles.h2}>Want to see who finished?</h2>
          <p className={styles.lede}>
            Set up a free class and share one join link. Setup offers to schedule a six-week quant lab: choose
            &ldquo;I don&apos;t have a date yet&rdquo; to skip it. Then assign each day&apos;s lesson from your class
            page, which shows who completed each one, with a CSV export for your gradebook.
          </p>
          <div className={unit.ctas}>
            <ActionLink href="/teach/new?src=investing-unit">Set up a free class</ActionLink>
            <ActionLink href="/demo" variant="secondary">See the teacher view</ActionLink>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="unit-faq">
        <div className={styles.narrow}>
          <h2 id="unit-faq" className={styles.h2}>Questions</h2>
          <Faq items={FAQS} />
          <p className={styles.fine}>
            Standard codes are the grade-12 Investing standards in the{" "}
            <a href={STANDARDS_SOURCE.href} className={styles.textLink} rel="noopener noreferrer" target="_blank">{STANDARDS_SOURCE.name}</a>{" "}
            ({STANDARDS_SOURCE.publisher}). The one-line descriptions are our summaries, so check the full wording in the
            standards, or in the{" "}
            <a href={STANDARDS_SOURCE.crosswalkHref} className={styles.textLink} rel="noopener noreferrer" target="_blank">Connecticut State Department of Education&apos;s grade-12 crosswalk</a>.
            Checked {STANDARDS_SOURCE.checked}.
          </p>
        </div>
      </section>
    </div>
  );
}
