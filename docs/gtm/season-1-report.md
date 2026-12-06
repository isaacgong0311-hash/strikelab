# Season 1 report (draft for Dec 20, 2026)

A skeleton with blanks. Every blank names where its number comes from. Most come from one paste of `scripts/metrics/season-1-report.sql` into the production Supabase SQL editor; "row N" means the row whose `ord` is N. Leave a blank empty until its query has filled it. Never write a zero for "not run yet".

**Run the queries only after** week 3 has closed (Dec 20, 23:59 New York) **and** a scoring run has happened since (`npm run season:score -- --apply`, or the `Season scoring` workflow). Rows 15 and 16 should then read 0. If either doesn't, the scores below aren't final: say so in the first line of the report.

| Run details | Value |
|---|---|
| `season-1-report.sql` run at (New York) | |
| Last scoring run (`--apply`) | |
| E: your own test accounts among the players (row 4) | count them yourself |

If E isn't zero, subtract it from rows 4, 5 and 6 (and from 1 to 3 for any test account made after Nov 1), and keep a line that says so.

## 1. The funnel

| Step | Number | Out of | % | Source |
|---|---|---|---|---|
| Accounts created since Nov 1 | | | | row 1 |
| … picked a handle | | row 1 | | row 2 |
| … started a Season 1 challenge | | row 1 | | row 3 |
| Players: started a Season 1 challenge (any account) | | | | row 4 |
| … submitted at least one | | row 4 | | row 5 |
| … got at least one official score | | row 4 | | row 6 |

Rows 1 to 3 and row 4 have different denominators on purpose. Row 4 also counts accounts made before Nov 1, so row 3 is not "row 4 minus old accounts". Don't mix them in one sentence.

Where sign-ups came from: paste the first result of `scripts/metrics/season-signups.sql` (sign-ups by channel) under this table. The second result lists inviters by handle, so take only two numbers from it: how many students brought in at least one friend, and how many friends signed up in all.

## 2. Did they come back?

| Step | Number | Out of | % | Source |
|---|---|---|---|---|
| Started week 1 | | | | row 7 |
| … also started week 2 | | row 7 | | row 8 |
| … also started week 3 | | row 7 | | row 9 |
| … started all three weeks | | row 7 | | row 10 |

This is week-over-week return among students, from timestamped attempt rows. It's the closest thing Season 1 has to the "week-4 retention" kill rule in the build plan, but it's a 3-week season, so call it what it is: "week-3 return of week-1 starters".

Device retention (D1, D7) is on `/admin/metrics`, from `activity_days` (since Nov 29). Those are browsers, not students: label them "devices". Per `metric-glossary.md`, don't estimate retention from `progress.completed`. Write "not yet measurable" instead.

## 3. Chapters, records and what's next

| Number | Value | Out of | Source |
|---|---|---|---|
| Chapters with at least one player | | | row 11 |
| Players in a chapter | | row 4 | row 12 |
| Players with an active record link | | row 4 | row 13 |
| Final placings signed off after a defense | | top 10 on the final board | row 14 |
| Players who asked to hear about Season 2 | | players | `next-season-optins.sql`, query 1 only |

The Season 2 opt-in row needs migration 0028. If it wasn't applied in time, write "not measured (migration 0028 not applied)", not 0.

## 4. Against the kill rule

The spec (§7) says: "Under 30 students in Season 1: the message or channel is wrong; fix that before building more."

Read it with **row 6 minus E**, players with an official score. That's the strictest of the three player counts, so it can't flatter the result. Put rows 4 and 5 beside it.

| | Value |
|---|---|
| Row 6 minus E | |
| 30 or more? | |

The number decides this, not an argument. If it's under 30, the next change in section 6 is about the message or the channel, not the product.

Two claims the application template wants that Season 1 **can't** support yet. Don't write them:
- "N students from **M schools**": there's no school field. Row 11 counts chapters (classes), and a chapter isn't a school until its leader confirms which school it is.
- "X% **came back for Season 2**": Season 2 hasn't run. The opt-in count is intent, not return.

## 5. What went wrong

Filled from the record so far: Vercel runtime errors, `docs/gtm/support-log.csv`, and merged fixes. Add anything a leader or student reported that didn't reach the support log.

| Date | What happened | Who it hit | Fix | Still open? |
|---|---|---|---|---|
| Nov 30 to Dec 6 | No production runtime errors (Vercel, checked Dec 6). Support log empty. | | | |
| Season-long | Official scores post only when someone runs the scorer against production. Until then, submitted work shows as waiting. | Every player, for as long as each gap lasted | #121 (daily scheduled scorer, off until its three secrets are added) | |
| Dec 6 | The "Tell me when Season 2 opens" button stays hidden until migration 0028 is applied. | Players in the last week | Apply 0028 | |

## 6. The next change

One change, aimed at the biggest drop. Compare these four shares and pick the lowest:

| Drop | Share | Rows |
|---|---|---|
| Sign-up to first challenge | | 3 ÷ 1 |
| Started to submitted | | 5 ÷ 4 |
| Submitted to scored | | 6 ÷ 5 |
| Week 1 to week 2 | | 8 ÷ 7 |

If submitted to scored is the lowest, that's an operations problem (scoring runs or reviews), not a student one. Fix it before anything else.

The change: ________. Log the decision in `docs/gtm/decision-log.md` with the date and the row it came from.

## Not in this report, on purpose

- Names, handles, ranks or anything about one student.
- Money: there are no paid seats yet. The intensive waitlist count is row 14 of `yc-snapshot.sql`, if it's wanted.
- Anything in Isaac's voice beyond these numbers. Isaac decides whether to send this and to whom.
