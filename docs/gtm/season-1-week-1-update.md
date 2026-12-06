# Season 1, week 1: the update (draft)

Numbers only. Every blank comes from one row of `scripts/metrics/season-week-count.sql`, run in the production Supabase SQL editor. Leave a blank as a blank until that query has filled it; never write a zero for "not run yet".

**Fill it in only after** week 1 has closed (Dec 6, 23:59 New York) **and** a scoring run has happened since (`npm run season:score -- --apply`, or the `Season scoring` workflow). Before that, "officially scored" undercounts: submitted work stays `submitted` until the scorer runs.

## The blanks

| Blank | Query row and column | Value |
|---|---|---|
| A: started week 1 | row `1`, `started` | |
| B: submitted week 1 | row `1`, `submitted` | |
| C: officially scored in week 1 | row `1`, `officially_scored` | |
| D: still waiting on a person | row `1`, `pending_review` | |
| E: your own test attempts in A | count them yourself | |
| Run at | date and time (New York) you ran it | |
| Scoring last ran | date and time of the last `--apply` run | |

## The update

> StrikeLab Season 1, week 1 (Nov 30 to Dec 6, 2026): **C** students got an official score on a timed, auto-graded options challenge. **B** submitted and **A** started. **D** submissions are waiting on a manual review. Source: a production query, run [Run at]; test accounts excluded (**E**).

If **E** is not zero, subtract it from A, B and C before sending, and keep the sentence that says so.

## Not in this update, on purpose

- Sign-ups, retention, chapters: different queries (`season-signups.sql`, `weekly-scorecard.sql`) and different denominators. They belong in the Dec 20 report.
- Ranks, handles or anything about one student.
- Anything in Isaac's voice beyond these numbers. Isaac decides whether to send it and to whom.
