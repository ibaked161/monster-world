-- HINWEIS: Arten-Obergrenze in mw_submit kommt jetzt aus public.mw_species (siehe supabase/arten.sql).
-- =========================================================
-- MONSTER WORLD – Online-Rangliste (Supabase, Projekt "pixel-slay")
-- Eigene Tabelle mw_leaderboard. Das Spiel kommt nicht direkt an die Tabelle,
-- alles läuft über die geprüften Funktionen unten.
-- Nutzt den Namensfilter ps_name_bad aus der Pixel-Slay-Rangliste.
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mw_leaderboard (
  player_id   uuid primary key,
  secret_hash text not null,
  name        text not null,
  gender      text not null default 'm',
  caught      integer not null default 0,   -- gefangene Monster
  fights      integer not null default 0,   -- bekämpfte Monster
  wins        integer not null default 0,   -- gewonnene Kämpfe
  species     integer not null default 0,   -- gefangene Arten
  places      integer not null default 0,   -- besuchte Orte
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  origin_hash text
);
alter table public.mw_leaderboard enable row level security;
revoke all on public.mw_leaderboard from anon, authenticated;
create unique index if not exists mw_leaderboard_name_idx on public.mw_leaderboard (lower(name));
create index if not exists mw_leaderboard_origin_idx on public.mw_leaderboard (origin_hash, created_at);
create index if not exists mw_leaderboard_caught_idx on public.mw_leaderboard (caught desc, fights desc);
create index if not exists mw_leaderboard_fights_idx on public.mw_leaderboard (fights desc, caught desc);
create index if not exists mw_leaderboard_species_idx on public.mw_leaderboard (species desc, caught desc);

-- Namen wie im Spiel säubern
create or replace function public.mw_clean_name(t text) returns text
language sql immutable set search_path = public as $f$
  select left(trim(regexp_replace(regexp_replace(coalesce(t, ''), '[^[:alnum:] _.!?ÄÖÜäöüß-]', '', 'g'), '\s+', ' ', 'g')), 14);
$f$;
revoke execute on function public.mw_clean_name(text) from public, anon, authenticated;

-- Ist ein Name noch frei? Antwort: 'ok', 'kurz', 'verboten' oder 'vergeben'
create or replace function public.mw_name_status(p_name text) returns text
language plpgsql stable security definer set search_path = public as $$
declare n text := public.mw_clean_name(p_name);
begin
  if char_length(n) < 2 then return 'kurz'; end if;
  if public.ps_name_bad(p_name) or public.ps_name_bad(n) then return 'verboten'; end if;
  if exists (select 1 from public.mw_leaderboard where lower(name) = lower(n)) then return 'vergeben'; end if;
  return 'ok';
end;
$$;

-- Werte melden (neuer Spieler oder Update). Unplausible Sprünge werden gekappt.
create or replace function public.mw_submit(
  p_player uuid, p_secret text, p_name text, p_gender text,
  p_caught integer, p_fights integer, p_wins integer, p_species integer, p_places integer
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  r     public.mw_leaderboard;
  h     text := encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex');
  n     text := public.mw_clean_name(p_name);
  secs  double precision;
  ip    text;
  ohash text;
  f int; c int; w int; s int; p int;
begin
  if char_length(coalesce(p_secret, '')) < 20 then raise exception 'Ungültiger Schlüssel'; end if;
  if least(p_caught, p_fights, p_wins, p_species, p_places) is null or least(p_caught, p_fights, p_wins, p_species, p_places) < 0 then
    raise exception 'Ungültige Werte';
  end if;

  select * into r from public.mw_leaderboard where player_id = p_player;

  if not found then
    if char_length(n) < 2 then raise exception 'Name zu kurz'; end if;
    if public.ps_name_bad(p_name) or public.ps_name_bad(n) then raise exception 'Name nicht erlaubt'; end if;
    perform pg_advisory_xact_lock(hashtext('monster-world-name:' || lower(n)));
    if exists (select 1 from public.mw_leaderboard where lower(name) = lower(n)) then raise exception 'Name schon vergeben'; end if;
    ip := split_part(coalesce(current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
                              current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1);
    ohash := encode(extensions.digest('monster-world:' || trim(ip), 'sha256'), 'hex');
    if trim(ip) <> '' and (select count(*) from public.mw_leaderboard
        where origin_hash = ohash and created_at > now() - interval '1 day') >= 5 then
      raise exception 'Zu viele neue Spieler von diesem Anschluss';
    end if;
    -- Start-Werte begrenzen (bestehende Spielstände dürfen etwas mitbringen)
    f := least(p_fights, 300); c := least(p_caught, f, 150); w := least(p_wins, f);
    s := least(p_species, c + 1, 149); p := least(p_places, 30);
    insert into public.mw_leaderboard (player_id, secret_hash, name, gender, caught, fights, wins, species, places, origin_hash)
    values (p_player, h, n, case when p_gender = 'w' then 'w' else 'm' end, c, f, w, s, p, ohash);
    return;
  end if;

  if r.secret_hash <> h then raise exception 'Falscher Schlüssel'; end if;
  secs := extract(epoch from now() - r.updated_at);
  if secs < 10 then return; end if;

  -- Ein Kampf dauert mindestens ein paar Sekunden: höchstens 1 Kampf pro 3 Sekunden
  f := greatest(r.fights, least(p_fights, r.fights + 3 + floor(secs / 3)::int));
  c := greatest(r.caught, least(p_caught, r.caught + 2 + floor(secs / 5)::int, f));
  w := greatest(r.wins, least(p_wins, f));
  s := greatest(r.species, least(p_species, r.species + 2 + floor(secs / 20)::int, c + 1, 149));
  p := greatest(r.places, least(p_places, r.places + 1 + floor(secs / 20)::int));

  update public.mw_leaderboard set caught = c, fights = f, wins = w, species = s, places = p, updated_at = now()
  where player_id = p_player;
end;
$$;

-- Bestenliste, sortiert nach 'caught', 'fights' oder 'species' (ohne geheime Spalten)
create or replace function public.mw_get_top(p_sort text default 'caught', p_limit integer default 50)
returns table (name text, gender text, caught integer, fights integer, wins integer, species integer, places integer)
language sql stable security definer set search_path = public as $$
  select name, gender, caught, fights, wins, species, places from public.mw_leaderboard
  order by case p_sort when 'fights' then fights when 'species' then species else caught end desc,
           case p_sort when 'caught' then fights else caught end desc, created_at
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- Eigener Platz (null, wenn noch nicht gemeldet)
create or replace function public.mw_get_rank(p_player uuid, p_sort text default 'caught')
returns integer
language sql stable security definer set search_path = public as $$
  with me as (select * from public.mw_leaderboard where player_id = p_player),
  v as (select o.*, case p_sort when 'fights' then o.fights when 'species' then o.species else o.caught end as k,
               case p_sort when 'caught' then o.fights else o.caught end as k2 from public.mw_leaderboard o),
  m as (select case p_sort when 'fights' then fights when 'species' then species else caught end as k,
               case p_sort when 'caught' then fights else caught end as k2, created_at from me)
  select 1 + count(*)::integer from v, m
  where v.k > m.k or (v.k = m.k and v.k2 > m.k2) or (v.k = m.k and v.k2 = m.k2 and v.created_at < m.created_at)
  having exists (select 1 from me);
$$;

revoke execute on function public.mw_name_status(text) from public;
revoke execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) from public;
revoke execute on function public.mw_get_top(text, integer) from public;
revoke execute on function public.mw_get_rank(uuid, text) from public;
grant execute on function public.mw_name_status(text) to anon, authenticated;
grant execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) to anon, authenticated;
grant execute on function public.mw_get_top(text, integer) to anon, authenticated;
grant execute on function public.mw_get_rank(uuid, text) to anon, authenticated;
