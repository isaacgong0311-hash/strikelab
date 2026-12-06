# Season 1 report (draft for Dec 20, 2026)

A skeleton with blanks. Every blank names where its number comes from. Most come from one paste of `scripts/metrics/season-1-report.sql` into the production Supabase SQL editor; "row N" means the row whose `ord` is N. Leave a blank empty until its query has filled it. Never write a zero for "not run yet".

**Run the queries only after** week 3 has closed (Dec 20, 23:59 New York) **and** a scoring run has happened since: `npm run season:score -- --apply`, or the `Season scoring` workflow from PR #121 once it's merged and its three secrets are set. Rows 18 and 19 should then read 0. If either doesn't, the scores below aren't final: say so in the first line of the report.

| Run details | Value |
|---|---|
| `season-1-report.sql` run at (New York) | |
| Last scoring run (`--apply`) | |

**Your own test accounts.** Count them separately for each row you adjust: rows 3, 5, 6, 7 and 8. One account can sit in some of these and not others; one that only opened a timer is in row 6 but not 7 or 8. Subtract each row's own count from that row only, and keep a line saying how many came out of each. Rows 9 to 17 aren't adjusted; say so if any test account is in them.

| Test accounts in | Row 3 | Row 5 | Row 6 | Row 7 | Row 8 |
|---|---|---|---|---|---|
| Count | | | | | |

## 1. The funnel

| Step | Number | Out of | % | Source |
|---|---|---|---|---|
| Accounts created since Nov 1 | | | | row 1 |
| … chapter leaders (own a class) | | row 1 | | row 2 |
| … student sign-ups (the rest) | | row 1 | | row 3 |
| Student sign-ups who picked a handle | | row 3 | | row 4 |
| Student sign-ups who started a Season 1 challenge | | row 3 | | row 5 |
| Players: started a Season 1 challenge (any account) | | | | row 6 |
| … submitted at least one | | row 6 | | row 7 |
| … got at least one official score | | row 6 | | row 8 |

Rows 3 to 5 count only accounts made since Nov 1. Row 6 also counts players whose accounts are older, so the two groups differ. Don't put them in one sentence.

Where sign-ups came from: `scripts/metrics/season-signups.sql`.
- From the first result (sign-ups by channel), merge every `visit-…` row into one "school visits" line before pasting. Those tags name schools, and the spec (§6.1) shows a school only when its chapter leader opts in.
- Friends who signed up in all: the `friend invite` row of that first result.
- Students who brought in at least one friend: the number of rows in the second result. It stops at 25 rows, so if it shows 25, write "25 or more". Paste nothing else from it, because it lists handles.

## 2. Did they come back?

| Step | Number | Out of | % | Source |
|---|---|---|---|---|
| Started week 1 | | | | row 9 |
| … also started week 2 | | row 9 | | row 10 |
| … also started week 3 | | row 9 | | row 11 |
| … started all three weeks | | row 9 | | row 12 |

This is week-over-week return among students, from timestamped attempt rows. It's the closest Season 1 gets to the build plan's "week-4 retention" kill rule, but the season is three weeks long, so call it "week-3 return of week-1 starters".

Device retention (D1, D7) is on `/admin/metrics`, from `activity_days`. It only covers the time since migration 0027 was applied: no earlier than Dec 2, when the beacon shipped (#112). `check-migrations.sql` shows whether 0027 is applied. These numbers count browsers, not students, so label them "devices". Per `metric-glossary.md`, don't estimate retention from `progress.completed`. Write "not yet measurable" instead.

## 3. Chapters, records and what's next

| Number | Value | Out of | Source |
|---|---|---|---|
| Chapters with at least one player | | | row 13 |
| Players in a chapter | | row 6 | row 14 |
| Players with an active record link | | row 6 | row 15 |
| Students in the final top 10 (ties can make it more than 10) | | | row 16 |
| … placing signed off after a defense | | row 16 | row 17 |
| Players who asked to hear about Season 2 | `players_opted_in` | that query's `players`, which means submitted at least one (row 7's definition) | `next-season-optins.sql`, query 1 only |

Row 17 stays 0 until the defenses are held. The sign-off queue opens the day after the season ends, so a 0 then means "defenses not yet held", and that's what to write.

The Season 2 opt-in row needs migration 0028. If it wasn't applied in time, write "not measured (migration 0028 not applied)", not 0.

## 4. Against the kill rule

The spec (§7) says: "Under 30 students in Season 1: the message or channel is wrong; fix that before building more."

Read it with **row 8**, players with an official score, minus the test accounts counted for row 8. That's the strictest of the three player counts, so it can't flatter the result. Put rows 6 and 7 beside it.

| | Value |
|---|---|
| Row 8 minus its test accounts | |
| 30 or more? | |

The number decides this, not an argument. If it's under 30, the next change in section 6 is about the message or the channel, not the product.

Two claims the application template wants that Season 1 **can't** support yet. Don't write them:
- "N students from **M schools**": there's no school field. Row 13 counts chapters (classes), and a chapter isn't a school until its leader confirms which school it is.
- "X% **came back for Season 2**": Season 2 hasn't run. The opt-in count is intent, not return.

## 5. What went wrong

Filled from what has been checked so far. Add anything a leader or student reported that didn't reach `docs/gtm/support-log.csv`.

| Date | What happened | Who it hit | Fix | Still open? |
|---|---|---|---|---|
| Dec 6 | Vercel's runtime-error view showed no errors for the 7 days before Dec 6, its longest window. How far back this plan keeps logs isn't confirmed, and Sentry wasn't checked. The support log was empty. | | | |
| Season-long | Official scores post only when someone runs the scorer against production. Until then, submitted work shows as waiting. | Every player, for as long as each gap lasted | PR #121: a daily scheduled scorer that does nothing until its three repository secrets are added | |
| Dec 6 | The "Tell me when Season 2 opens" button stays hidden until migration 0028 is applied. | Players in the last week | Apply 0028 | |

## 6. The next change

One change, aimed at the biggest drop. Compare these four shares and pick the lowest:

| Drop | Share | Rows |
|---|---|---|
| Student sign-up to first challenge | | 5 ÷ 3 |
| Started to submitted | | 7 ÷ 6 |
| Submitted to scored | | 8 ÷ 7 |
| Week 1 to week 2 | | 10 ÷ 9 |

If submitted to scored is the lowest, that's an operations problem (scoring runs or reviews), not a student one. Fix it before anything else.

The change: ________. Log the decision in `docs/gtm/decision-log.md` with the date and the row it came from.

## Not in this report, on purpose

- Names, handles, ranks, school names or anything else about one student.
- Money. The only paid offer is the $349 January Intensive, waitlist only, with no charge until a cohort fills (`docs/investor/claim-ledger.md`, C04). Whether there's any revenue is marked Unknown there (C08), and this report doesn't change that. The waitlist count is row 14 of `yc-snapshot.sql`, if it's wanted.
- Anything in Isaac's voice beyond these numbers. Isaac decides whether to send this and to whom.
