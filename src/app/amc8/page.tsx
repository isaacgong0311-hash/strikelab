import type { Metadata } from "next";
import TestReview from "@/components/amc8/TestReview";
import { pageMetadata } from "@/lib/seo";
import styles from "./amc8.module.css";

export const metadata: Metadata = pageMetadata({
  path: "/amc8",
  title: "AMC 8 practice test review: where did your points go?",
  description: "Mark the problems you missed on an AMC 8 practice test, say what happened, and get a dated study plan up to test day. Free, no account.",
});

export default function Amc8Page() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Where did your points go?</h1>
      <p className={styles.lede}>Review an AMC 8 practice test in two minutes and leave with a plan up to test day.</p>
      <TestReview />
      <section className={styles.notes} aria-labelledby="amc8-notes">
        <h2 id="amc8-notes">Good to know</h2>
        <dl>
          <dt>Which practice test?</dt>
          <dd>Any full one you&apos;ve taken with a 40-minute clock and marked. You bring the test; we never show or store its problems.</dd>
          <dt>Why ask what happened?</dt>
          <dd>A slip and a topic you haven&apos;t learned need different work. More geometry won&apos;t fix a misread question.</dd>
          <dt>Who sees my answers?</dt>
          <dd>Nobody. They stay in this browser, and there&apos;s no account or email to give.</dd>
        </dl>
        <p className={styles.fine}>StrikeLab is independent. It isn&apos;t affiliated with or endorsed by the Mathematical Association of America, which runs the AMC 8.</p>
      </section>
    </div>
  );
}
