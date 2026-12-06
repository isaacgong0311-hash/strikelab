-- Season 1, week by week: how many students started, submitted and got an
-- official score. Read-only. Run in the production Supabase SQL editor.
-- Aggregates only: no names, emails or handles.
--
-- Dec 6 update: the week-1 row's `officially_scored` is "students with an
-- official score". Week 1 closes Dec 6 23:59 New York, so a run before then
-- is a count so far; say so, with the time you ran it. The last row counts
-- distinct students across every week, so it is not the sum of the rows.
--
-- "Officially scored" uses the leaderboard's definition: status 'scored'
-- with an official_score. pending_review is submitted work still waiting on
-- a score. Accounts are not filtered, so your own test attempts count: say
-- how many of the total are yours.
--
-- An error saying public.season_attempts doesn't exist means migration 0024
-- isn't applied. seasonWeekCount.db.test.ts runs this against the seed.
with weeks as (
  select c.id, c.week, c.opens_at, c.closes_at
  from public.season_challenges c
  where c.season_id = 's1-2026'
),
attempts as (
  select a.user_id, w.week, a.submitted_at, a.status, a.official_score,
         (a.status = 'scored' and a.official_score is not null) as scored
  from public.season_attempts a
  join weeks w on w.id = a.challenge_id
)
select w.week::text as week,
       to_char(w.closes_at at time zone 'America/New_York', 'YYYY-MM-DD HH24:MI') as closes_at_eastern,
       case when now() < w.opens_at then 'not open yet'
            when now() <= w.closes_at then 'open'
            else 'closed' end as state,
       count(a.user_id) as started,
       count(a.user_id) filter (where a.submitted_at is not null) as submitted,
       count(a.user_id) filter (where a.scored) as officially_scored,
       count(a.user_id) filter (where a.status = 'pending_review') as pending_review,
       round(avg(a.official_score) filter (where a.scored), 1) as mean_official_score
from weeks w
left join attempts a on a.week = w.week
group by w.week, w.opens_at, w.closes_at
union all
select 'all weeks (distinct students)', null, null,
       count(distinct a.user_id),
       count(distinct a.user_id) filter (where a.submitted_at is not null),
       count(distinct a.user_id) filter (where a.scored),
       count(distinct a.user_id) filter (where a.status = 'pending_review'),
       null
from attempts a
order by 1;
