-- 0028: "Tell me when the next season opens" (Dec 5, 2026).
--
-- One row per student per finished season: the student asked to hear when
-- the season after `after_season_id` opens. The founder emails them by hand
-- (scripts/metrics/next-season-optins.sql); nothing here sends mail. The
-- share of a season's players who opt in, and later play the next one, is
-- the "came back for Season 2" figure in the YC plan.
--
-- Students read, add and remove only their own row, so they can change their
-- mind. Leaders and other students see nothing.
--
-- The app tolerates this migration being unapplied: /seasons and the
-- dashboard hide the button when the table is missing.

create table if not exists public.season_interest (
  user_id uuid not null references auth.users (id) on delete cascade,
  after_season_id text not null references public.seasons (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, after_season_id)
);

alter table public.season_interest enable row level security;

drop policy if exists "Students read own season interest" on public.season_interest;
create policy "Students read own season interest"
  on public.season_interest for select
  using (auth.uid() = user_id);

drop policy if exists "Students add own season interest" on public.season_interest;
create policy "Students add own season interest"
  on public.season_interest for insert
  with check (auth.uid() = user_id);

drop policy if exists "Students remove own season interest" on public.season_interest;
create policy "Students remove own season interest"
  on public.season_interest for delete
  using (auth.uid() = user_id);

grant select, insert, delete on public.season_interest to authenticated;
