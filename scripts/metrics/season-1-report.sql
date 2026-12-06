-- Season 1 report (Dec 20): the funnel with its denominators, in one paste.
-- Read-only. Run in the production Supabase SQL editor after the last scoring
-- run that follows week 3's close (Dec 20, 23:59 New York). Aggregates only:
-- no names, emails, handles or ids, so the result can go anywhere.
--
-- One row per number. `out_of` is the row it is a share of, so
-- docs/gtm/season-1-report.md copies value, out_of and pct without any sums.
--
-- Definitions, the same as season-week-count.sql and the leaderboard:
--   player             has a season_attempts row for a Season 1 challenge
--   submitted          that row has submitted_at
--   officially scored  status 'scored' with an official_score
--   sign-up            an account created from Nov 1, 2026 00:00 New York
--                      (the same start as season-signups.sql) until now
--   chapter            a class with at least one player in it
-- Accounts are not filtered: your own test accounts count. Say how many.
--
-- Rows 15 and 16 should be 0 once scoring has run and every review is done.
-- If not, the scores in the report are not final: say so.
--
-- season1Report.db.test.ts runs this against the seed.
with s1 as (
  select id, week from public.season_challenges where season_id = 's1-2026'
),
att as (
  select a.user_id, s1.week, a.status,
         a.submitted_at is not null as submitted,
         (a.status = 'scored' and a.official_score is not null) as scored
  from public.season_attempts a
  join s1 on s1.id = a.challenge_id
),
players as (
  select user_id,
         bool_or(submitted) as submitted,
         bool_or(scored) as scored,
         bool_or(week = 1) as w1,
         bool_or(week = 2) as w2,
         bool_or(week = 3) as w3
  from att
  group by user_id
),
signups as (
  select u.id, p.handle
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.created_at >= timestamptz '2026-11-01 00:00:00 America/New_York'
),
n as (
  select
    (select count(*) from signups) as signups,
    (select count(*) from signups where handle is not null) as signups_handle,
    (select count(*) from signups s join players p on p.user_id = s.id) as signups_played,
    (select count(*) from players) as players,
    (select count(*) from players where submitted) as submitted,
    (select count(*) from players where scored) as scored,
    (select count(*) from players where w1) as w1,
    (select count(*) from players where w1 and w2) as w1_w2,
    (select count(*) from players where w1 and w3) as w1_w3,
    (select count(*) from players where w1 and w2 and w3) as all_weeks,
    (select count(distinct m.class_id) from public.class_members m
       join players p on p.user_id = m.student_id) as chapters,
    (select count(distinct m.student_id) from public.class_members m
       join players p on p.user_id = m.student_id) as players_in_chapter,
    (select count(*) from public.record_shares r
       join players p on p.user_id = r.user_id
       where r.revoked_at is null) as shared_record,
    (select count(*) from public.verifications v
       where v.kind = 'placing' and v.subject_id like 's1-2026:%') as placings_signed_off,
    (select count(*) from att where status = 'submitted') as waiting_for_scorer,
    (select count(*) from att where status = 'pending_review') as waiting_for_review
)
select r.ord, r.section, r.metric, r.value, r.out_of,
       round(100.0 * r.value / nullif(r.out_of, 0), 1) as pct
from n
cross join lateral (values
  ( 1, 'sign-ups',  'accounts created since Nov 1',                 n.signups,             null::bigint),
  ( 2, 'sign-ups',  'of those, picked a handle',                    n.signups_handle,      n.signups),
  ( 3, 'sign-ups',  'of those, started a Season 1 challenge',       n.signups_played,      n.signups),
  ( 4, 'players',   'started a Season 1 challenge (any account)',   n.players,             null),
  ( 5, 'players',   'submitted at least one',                       n.submitted,           n.players),
  ( 6, 'players',   'got at least one official score',              n.scored,              n.players),
  ( 7, 'return',    'started week 1',                               n.w1,                  null),
  ( 8, 'return',    'of week-1 starters, started week 2',           n.w1_w2,               n.w1),
  ( 9, 'return',    'of week-1 starters, started week 3',           n.w1_w3,               n.w1),
  (10, 'return',    'of week-1 starters, started all three weeks',  n.all_weeks,           n.w1),
  (11, 'chapters',  'chapters with at least one player',            n.chapters,            null),
  (12, 'chapters',  'players in a chapter',                         n.players_in_chapter,  n.players),
  (13, 'records',   'players with an active record link',           n.shared_record,       n.players),
  (14, 'records',   'final placings signed off after a defense',    n.placings_signed_off, null),
  (15, 'open',      'attempts submitted, scorer has not run',       n.waiting_for_scorer,  null),
  (16, 'open',      'attempts waiting on a manual review',          n.waiting_for_review,  null)
) as r(ord, section, metric, value, out_of)
order by r.ord;
