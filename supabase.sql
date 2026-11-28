-- Kensun Teräkiri: seuran tulostaulu
-- Aja Supabasen SQL Editorissa kerran. Täytä sen jälkeen config.js.

create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name       text not null check (char_length(name) between 2 and 16 and name !~ '[<>"\\]'),
  distance   int  not null check (distance in (500, 1500)),
  time_ms    int  not null,
  -- Pelin fysiikka ei salli nopeampia aikoja, joten sitä nopeammat hylätään.
  check ((distance = 500  and time_ms between 24000 and 180000)
      or (distance = 1500 and time_ms between 64000 and 600000))
);

alter table public.scores enable row level security;

-- Kuka tahansa voi lukea listan ja lisätä ajan. Muokkaus ja poisto vain ylläpidolta (Supabasen hallintanäkymä).
create policy "lue kaikki"  on public.scores for select to anon using (true);
create policy "lisää aika" on public.scores for insert to anon with check (true);

-- Jokaisen nimimerkin paras aika per matka
create or replace view public.leaderboard with (security_invoker = on) as
select distinct on (distance, lower(name)) name, distance, time_ms, created_at
from public.scores
order by distance, lower(name), time_ms;

grant select on public.leaderboard to anon;
grant select, insert on public.scores to anon;
