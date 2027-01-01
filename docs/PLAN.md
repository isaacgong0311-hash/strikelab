# StrikeLab: the plan on one page

**Updated:** 2026-12-31. **This page wins** over the older plans in `docs/superpowers/plans/` on what to do next. They still hold the detail: metric definitions (`docs/gtm/metric-glossary.md`), proof thresholds (the company-design spec), the build queue (mega plan §7).

## Where we are
**Being tried with friends (2026-12-31, Isaac asked for it): One-Off.** A live math game at `/oneoff` (code in `src/lib/oneoff`), reached only by link: not in the menu or search. Everyone makes the same number in a minute, and each idea is worth 100 points split between everyone who had it. No classroom features yet, on purpose. **Test:** play it with 3 groups of friends. If at least 2 groups ask for another game without being prompted, try it on paper or live at a math club; if not, stop. It doesn't replace the AMC 8 direction below unless Isaac says so.

**Direction (2026-12-30, Isaac asked for a pivot; the pick below is the agent's proposal until he confirms it): help students get their lost points back on the AMC 8.** A student marks what they missed on a practice test, says why, and gets a dated plan up to test day (`/` and `/amc8`, code in `src/lib/amc8`). Why this: families already pay for contest prep, Isaac has been the student, and the test is Jan 21 to 27. Reasons, prices seen and rejected ideas: `docs/gtm/decision-log.md`, 2026-12-30.

**The test, and when to stop.** By Jan 20: 10 students review a real practice test while Isaac watches, and 3 parents pay for a person to go through one test with their child. If fewer than 5 of the 10 come back with a second test, the plan isn't useful; fix that before promoting it. If 0 of 10 parents asked will pay, parents of AMC 8 students aren't the buyer. Asking parents, setting a price and taking money are Isaac's.

**Direction (2026-12-29, Isaac): the front door is a daily game.** Isaac asked for a new premise that is easier to get users with. Ballpark (`/` and `/play`, code in `src/lib/ballpark`) is five number guesses a day with a bet on each: no account, the same five for everyone, and a challenge link after every round. Lessons, seasons and clubs stay live behind it. Ballpark is now a side game.

**Direction (2026-10-16): StrikeLab is a proving ground.** Free four-week seasons of timed challenges, a defended capstone and a verified record; parents pay for a January intensive; sponsors fund seasons later; clubs are chapters. Spec: `docs/superpowers/specs/2026-10-16-strikelab-proving-ground-design.md`. Build plan for the Oct 31 milestone: `docs/superpowers/plans/2026-10-16-seasons-and-waitlist.md` (built: `/seasons`, timed attempts, handles, leaderboards, `/intensive` waitlist).

## Now (Dec 6): Season 1 is live, Nov 30 to Dec 20
**Isaac handed the project to the agent on Dec 6.** The agent runs the loop without check-ins: production health every day (`season-watch`), then the backlog below in order, each change shipped once CI is green. The "Still ask first" list below still applies. Production SQL and secrets stay with Isaac, because the Supabase connector here can't see the production project and this laptop's `.env.local` has no service-role key.

Only Isaac can do these, in this order:
1. **Scoring.** Official scores post only when `scripts/seasons/score.mjs --apply` runs against production. Either keep running `npm run season:score`, then `npm run season:score -- --apply`, every day, or switch on the `Season scoring` GitHub Actions workflow (#121) by adding three repository secrets: `SEASON_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SEASON_PARAM_SECRET` (exactly the Vercel value). Then run it once from the Actions tab as a dry run. Week 1 closes Dec 6 23:59 New York.
2. **Apply migration `0028_season_interest.sql`** (#119) before the last week opens on Dec 14. Until then the "Tell me when Season 2 opens" button stays hidden.
3. **Week-1 count,** after the first scoring run that follows the close: paste `scripts/metrics/season-week-count.sql` into the production SQL editor, put the numbers into `docs/gtm/season-1-week-1-update.md`, and send it if you want to.
4. **Season 1 report,** Dec 21 or later, after the last scoring run: paste `scripts/metrics/season-1-report.sql` into the production SQL editor and fill the blanks in `docs/gtm/season-1-report.md`.

## Next gate
**Oct 31:** Chapter 1 started, 3 judges asked, eligibility rules read, seasons live on the site. **Nov 29:** 100 sign-ups and 5 chapters for Season 1 (Nov 30 to Dec 20). **Dec 20:** Season 1 ends; the report (funnel with denominators, failures, the next change) reconciles to queries Isaac ran. Kill rules are in the spec, section 7. Full gate list and kill rules: `docs/superpowers/plans/2026-10-15-build-plan-to-yc.md` §2.

## Open decisions
| Decision | Owner | Needed by |
|---|---|---|
| ~~Delete or hide the extras~~ **Decided 2026-10-16: delete.** Done: Electron, Capacitor, Spline, archive, sandbox, challenges, leaderboard, their AI routes | Isaac | Done |
| Which payer to test first: leader/school, parent, sponsor, partner org (default: all four, small) | Isaac | Oct 23 |
| Does YC take under-18s / Early Decision for high schoolers | Isaac (read the source) | Oct 31 |
| Role and arrangement with the new teammate (and a written contributor/IP agreement) | Isaac + teammate + a parent | Before they commit code or copy |

## Kill rules (decided in advance)
- 100 contacts, fewer than 3 cohorts: the club wedge is wrong; switch to the partner channel or parent-paid.
- Leaders like it but 0 of 10 would pay or find a payer: leaders are a channel, not a buyer; make the best-signal payer primary.
- Week-4 retention under 40% after one fix cycle: it is a product problem; stop scaling outreach and fix the named bottleneck.

## Stop-doing list
No new strategy documents. No new tracks. No new integrations. No features before the scorecard names them. No claim on a public page without a source.

## Working agreement with the agent (decided 2026-11-20; wins over the older "ask before merging" rule)

**Standing permission.** The agent ships the whole loop without stopping to ask: implement, test, commit, push, open a PR, wait for green CI (GitHub `test` plus the Vercel preview), merge to master, then smoke-test production. Never merge on red. The `ship` skill (`.claude/skills/ship/SKILL.md`) is that loop.

**Still ask first, every time:**
- Applying a database migration. Isaac does it by hand in Supabase. Code must tolerate it being unapplied, and the final message lists which to apply and in what order.
- Sending any message to a real person (email, Discord, DM, outreach, YC form).
- Money: Stripe live keys, prices, refunds, any paid service. Default to free tools.
- Production data writes or deletes, and running the rehearsal seed against anything but staging or local.
- Force-push, history rewrites, deleting branches that hold unmerged work.
- Minor or major dependency upgrades (patch bumps for a security advisory are fine).
- Anything in Isaac's own voice: YC personal answers, videos, outreach text sent under his name.
- Any public claim without a dated source (`docs/investor/claim-ledger.md`).

**Freeze Nov 27 to Dec 1.** Only fixes for something a real student or leader hit. No refactors, no polish, no dependency changes.

**Backlog the agent pulls from, in order.** When told "keep going" with no other direction, take the first unchecked item, ship it, then take the next.
1. [x] Season 1 pre-flight on a staging build (`season-preflight` skill): invite, join, handle, timed attempt, official score, record page, defense sign-off. Fix what breaks. *(Nov 22: code blockers fixed in #94. Nov 27: full re-check after #104-#107 — all season-integrity rules confirmed, no product regressions in 646 vitest + 33 Playwright specs, production matches master. Still unverified end to end: a real signed-in browser attempt through /record (the Nov 23 rehearsal verified this directly against the production DB instead). `docs/gtm/season-preflight-2026-11-27.md`.)*
2. [x] R4: reach the first Run sooner on lessons, and check coding on a phone *(#96, Nov 22)* (`docs/superpowers/plans/2026-11-16-remodel-work-plan.md`).
3. [x] Design polish rows 4, 5, 6 *(remodel v2: #93, #95, #96, #98, #99, #101)* (`polish-ui` skill, `docs/superpowers/plans/2026-11-19-design-polish-plan.md`).
4. [x] Draft PR #79: rebase or close with a one-line reason. *(Dec 2: recommend close. It adds an options track and an AI mistake-coaching route, both against the stop-doing list, plus outreach drafts in Isaac's voice. Dec 5: closed with that reason; the branch `codex/outreach-learning-20261029` is kept, so it can be reopened.)*
5. [x] Triage the `npm audit` findings beyond Next: which are production dependencies, which are dev-only. *(Dec 2: `docs/trust/npm-audit-2026-12-02.md`. Nothing reachable at runtime. `npm audit fix` is lockfile-only but includes minor bumps (Sentry 10.67 → 10.78), so it waits for Isaac's OK.)*
6. [ ] Delete legacy `globals.css` selectors as pages move to tokens (R5). *(About 1,400 lines gone across #93, #96, #98, #100. Dec 3: the dashboard's `db-*` rules moved to `dashboard.module.css`, 557 more lines; only the shared `db-panel*` and `db-mini-bar*` stay global. Dec 5: the class page's `assign-*`/`assignment-*` rules moved to `dashboard/class/[id]/assignments.module.css`, 126 more lines. Dec 6: Checkpoint (`cp-*`) and the activity heatmap (`ah-*`) moved to their own modules, and the unused `sl-btn-primary`/`sl-btn-ghost`, `sl-faq-answer` and `v2-arr` rules went; `globals.css` is 1,550 lines. Settings needed nothing: its own rules were already tokens in `foundation.css`. Dec 6: the binomial tree (`btree-*`) and payoff diagram (`payoff-*`) followed; `globals.css` is 1,447 lines. Each move was checked by comparing every computed style in the widget against the previous commit at 375px and 1280px across its interactive states; wait for the lesson's exercise section to finish loading first, or offsets below it differ. Dec 6: the AI practice problem (`pr-*`) followed, compared across all seven of its states with the generator stubbed (offer, generator error, generating, ready, failing run, passing run, solution shown); `globals.css` is 1,364 lines. Dec 6: the cohort launch panel and its break-week picker (`cohort-*`) followed into one shared module, `components/cohort/cohort.module.css`, compared in three states on a scratch page that rendered the class-page panel (not launched and launched) and the `/teach/new` picker; `globals.css` is 1,209 lines. Next: `ai-*` (tutor, code review, explain-a-selection); `fsb-*` and `viz-*` are shared by three components.)*

7. [x] `/investing-unit`: a seven-period investing unit (one lesson a day) for high-school personal finance courses, built only from the existing Investing Fundamentals lessons, sandboxes and quizzes, mapped to the 2021 national grade-12 Investing standards. *(Dec 3: Isaac approved pitching it as "the investing unit alongside the course you already teach", not as financial literacy. Answer keys are tested against the sandbox math in `src/lib/teach/investingUnit.test.ts`.)*
8. [x] Season 1 finale (#119, Dec 6): a recap for each student once the last week closes, and a "tell me when Season 2 opens" list that stays reachable after Season 2 is seeded. Needs migration 0028.
9. [x] Daily scoring without a laptop (#121, merged Dec 6): the `Season scoring` workflow, off until Isaac adds its three secrets. A manual dry run on Dec 6 with no secrets skipped every step after the gate and passed, as designed.
10. [ ] Dec 20: the Season 1 report (`season-watch`). **Prepared Dec 6:** the draft is `docs/gtm/season-1-report.md` and its one-paste query is `scripts/metrics/season-1-report.sql` (tested in `season1Report.db.test.ts`). Left: keep section 5 current through Dec 20, then fill the blanks once Isaac has run the query.

**Tools in the repo.** Skills: `ship`, `season-preflight`, `polish-ui`, `season-watch`, `fan-out`. Subagents (`.claude/agents/`): `qa-walkthrough`, `pr-reviewer`, `season-doctor`, `claims-auditor`. Codex gets the same skills in `.agents/skills/` and the same reviewers in `.codex/agents/`; when you change one copy, change the other.

## Weekly (30 minutes, same slot)
Contacts, replies, calls, yeses, payer split (`npm run pipeline`); the single biggest bottleneck; one decision, logged in `docs/gtm/decision-log.md`.
