-- 0027: anonymous activity days (Nov 29, 2026).
--
-- One row per device, local calendar day and kind of activity, so the founder
-- can measure daily and weekly actives and retention (D1, D7, D30, weekly
-- cohorts) for the YC application and the scorecard. Vercel Web Analytics is
-- not enabled on the project, so before this there was no usage measure at all.
--
-- Nothing here identifies a student: device_id is a random UUID the browser
-- makes for itself (localStorage), and there is no user id, IP, name or email.
-- Browsers that send Global Privacy Control or Do Not Track never write a row.
--
-- Writes go through POST /api/activity with the service role (production only);
-- reads only from the founder metrics page. No RLS policies, so the anon and
-- authenticated roles can do nothing with this table.

create table if not exists public.activity_days (
  device_id uuid not null,
  day date not null,
  kind text not null check (kind in (
    'visit', 'lesson', 'session', 'practice', 'season',
    'train_sprint', 'train_market', 'train_puzzle'
  )),
  first_seen_at timestamptz not null default now(),
  primary key (device_id, day, kind)
);

alter table public.activity_days enable row level security;

create index if not exists activity_days_day_idx on public.activity_days (day);
