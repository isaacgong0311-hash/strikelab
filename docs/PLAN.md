# StrikeLab: the plan on one page

**Updated:** 2026-10-16. **This page wins** over the older plans in `docs/superpowers/plans/` on what to do next. They still hold the detail: metric definitions (`docs/gtm/metric-glossary.md`), proof thresholds (the company-design spec), the build queue (mega plan §7).

## Where we are
**Direction (2026-10-16): StrikeLab is a proving ground.** Free four-week seasons of timed challenges, a defended capstone and a verified record; parents pay for a January intensive; sponsors fund seasons later; clubs are chapters. Spec: `docs/superpowers/specs/2026-10-16-strikelab-proving-ground-design.md`. Build plan for the Oct 31 milestone: `docs/superpowers/plans/2026-10-16-seasons-and-waitlist.md` (built: `/seasons`, timed attempts, handles, leaderboards, `/intensive` waitlist).

## This week (in this order)
1. **Founder:** apply migration `0024` (the one-file bundle), set `SEASON_PARAM_SECRET` in Vercel, start Chapter 1 at your school, email 3 finance people asking them to judge, read YC's and PearX's eligibility rules yourself.
2. **Teammate:** community posts and in-person visits pointing to `/seasons` (`docs/gtm/marketing-lead-onboarding.md`).
3. **Agent (Nov 29 milestone):** official server-side scoring, the record page, defense sign-off, a rehearsal season.

## Next gate
**Oct 31:** Chapter 1 started, 3 judges asked, eligibility rules read, seasons live on the site. **Nov 29:** 100 sign-ups and 5 chapters for Season 1 (Nov 30 to Dec 20). Kill rules are in the spec, section 7. Full gate list and kill rules: `docs/superpowers/plans/2026-10-15-build-plan-to-yc.md` §2.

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

**Tools in the repo.** Skills: `ship`, `season-preflight`, `polish-ui`, `season-watch`, `fan-out`. Subagents (`.claude/agents/`): `qa-walkthrough`, `pr-reviewer`, `season-doctor`, `claims-auditor`. Codex gets the same skills in `.agents/skills/` and the same reviewers in `.codex/agents/`; when you change one copy, change the other.

## Weekly (30 minutes, same slot)
Contacts, replies, calls, yeses, payer split (`npm run pipeline`); the single biggest bottleneck; one decision, logged in `docs/gtm/decision-log.md`.
