-- Who asked to hear when the next season opens (migration 0028). Run in the
-- production Supabase SQL editor. An error saying public.season_interest
-- doesn't exist means 0028 isn't applied.
-- nextSeasonOptins.db.test.ts runs both queries against the seed.

-- 1. The count, with its denominator. "Players" are students who submitted
--    at least one challenge this season. Aggregates only: paste this one
--    anywhere.
with players as (
  select distinct a.user_id
  from public.season_attempts a
  join public.season_challenges c on c.id = a.challenge_id
  where c.season_id = 's1-2026' and a.submitted_at is not null
),
optins as (
  select user_id from public.season_interest where after_season_id = 's1-2026'
)
select (select count(*) from players) as players,
       (select count(*) from optins) as opted_in,
       (select count(*) from optins o where o.user_id in (select user_id from players)) as players_opted_in;

-- 2. The addresses, for the one email when the next season opens. This
--    result has email addresses in it: put them in BCC, send one message,
--    and don't paste them anywhere else.
select u.email
from public.season_interest i
join auth.users u on u.id = i.user_id
where i.after_season_id = 's1-2026'
  and u.email is not null
order by i.created_at;
