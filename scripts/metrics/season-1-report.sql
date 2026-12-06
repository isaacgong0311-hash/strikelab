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
--   chapter leader     a sign-up who owns a class; student sign-ups are the rest
--   chapter            a class with at least one player in it
--   final top 10       rank <= 10 on public.season_leaderboard('s1-2026'), the
--                      board students see (ties can make it more than 10)
-- Accounts are not filtered: your own test accounts count. Say how many.
--
-- Rows 18 and 19 should be 0 once scoring has run and every review is done.
-- If not, the scores in the report are not final: say so. Row 17 stays 0
-- until the top-10 defenses are held; the queue opens the day after the
-- season ends.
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
  select u.id, p.handle,
         exists (select 1 from public.classes c where c.teacher_id = u.id) as leader
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.created_at >= timestamptz '2026-11-01 00:00:00 America/New_York'
),
students as (
  select * from signups where not leader
),
top10 as (
  select handle from public.season_leaderboard('s1-2026') where rank <= 10
),
n as (
  select
    (select count(*) from signups) as signups,
    (select count(*) from signups where leader) as leaders,
    (select count(*) from students) as students,
    (select count(*) from students where handle is not null) as students_handle,
    (select count(*) from students s join players p on p.user_id = s.id) as students_played,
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
    (select count(*) from top10) as top10,
    (select count(distinct v.user_id) from public.verifications v
       join public.profiles p on p.id = v.user_id
       join top10 t on t.handle = p.handle
       where v.kind = 'placing' and v.subject_id like 's1-2026:%') as top10_signed_off,
    (select count(*) from att where status = 'submitted') as waiting_for_scorer,
    (select count(*) from att where status = 'pending_review') as waiting_for_review
)
select r.ord, r.section, r.metric, r.value, r.out_of,
       round(100.0 * r.value / nullif(r.out_of, 0), 1) as pct
from n
cross join lateral (values
  ( 1, 'sign-ups', 'accounts created since Nov 1',                  n.signups,            null::bigint),
  ( 2, 'sign-ups', 'of those, chapter leaders (own a class)',       n.leaders,            n.signups),
  ( 3, 'sign-ups', 'student sign-ups (the rest)',                   n.students,           n.signups),
  ( 4, 'sign-ups', 'of student sign-ups, picked a handle',          n.students_handle,    n.students),
  ( 5, 'sign-ups', 'of student sign-ups, started a challenge',      n.students_played,    n.students),
  ( 6, 'players',  'started a Season 1 challenge (any account)',    n.players,            null),
  ( 7, 'players',  'submitted at least one',                        n.submitted,          n.players),
  ( 8, 'players',  'got at least one official score',               n.scored,             n.players),
  ( 9, 'return',   'started week 1',                                n.w1,                 null),
  (10, 'return',   'of week-1 starters, started week 2',            n.w1_w2,              n.w1),
  (11, 'return',   'of week-1 starters, started week 3',            n.w1_w3,              n.w1),
  (12, 'return',   'of week-1 starters, started all three weeks',   n.all_weeks,          n.w1),
  (13, 'chapters', 'chapters with at least one player',             n.chapters,           null),
  (14, 'chapters', 'players in a chapter',                          n.players_in_chapter, n.players),
  (15, 'records',  'players with an active record link',            n.shared_record,      n.players),
  (16, 'records',  'students in the final top 10',                  n.top10,              null),
  (17, 'records',  'of those, placing signed off after a defense',  n.top10_signed_off,   n.top10),
  (18, 'open',     'attempts submitted, scorer has not run',        n.waiting_for_scorer, null),
  (19, 'open',     'attempts waiting on a manual review',           n.waiting_for_review, null)
) as r(ord, section, metric, value, out_of)
order by r.ord;
