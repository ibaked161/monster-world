-- HINWEIS: mw_clean_monster wurde durch supabase/arten.sql ersetzt (alle Arten tauschbar).
-- =========================================================
-- MONSTER WORLD – Tauschen per Code und Cloud-Spielstand
-- Tabellen sind nicht direkt erreichbar, nur über die Funktionen.
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Cloud-Spielstand ----------
create table if not exists public.mw_saves (
  key_hash    text primary key,              -- Hash des Codes, der Code selbst wird nie gespeichert
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  origin_hash text
);
alter table public.mw_saves enable row level security;
revoke all on public.mw_saves from anon, authenticated;

create or replace function public.mw_origin_hash(p_salt text) returns text
language sql stable set search_path = public, extensions as $f$
  select case when trim(ip) = '' then null else encode(extensions.digest(p_salt || ':' || trim(ip), 'sha256'), 'hex') end
  from (select split_part(coalesce(current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
                                   current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1) as ip) s;
$f$;
revoke execute on function public.mw_origin_hash(text) from public, anon, authenticated;

create or replace function public.mw_cloud_save(p_code text, p_data jsonb) returns timestamptz
language plpgsql security definer set search_path = public, extensions as $$
declare h text; ohash text; r public.mw_saves;
begin
  if p_code is null or p_code !~ '^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$' then raise exception 'Ungültiger Code'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 1000000 then raise exception 'Ungültiger Spielstand'; end if;
  h := encode(extensions.digest('mw-cloud:' || p_code, 'sha256'), 'hex');
  select * into r from public.mw_saves where key_hash = h;
  if not found then
    ohash := public.mw_origin_hash('mw-cloud');
    if ohash is not null and (select count(*) from public.mw_saves where origin_hash = ohash and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Zu viele neue Cloud-Speicher von diesem Anschluss';
    end if;
    insert into public.mw_saves (key_hash, data, origin_hash) values (h, p_data, ohash);
    return now();
  end if;
  if extract(epoch from now() - r.updated_at) < 15 then return r.updated_at; end if;
  update public.mw_saves set data = p_data, updated_at = now() where key_hash = h;
  return now();
end;
$$;

create or replace function public.mw_cloud_load(p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r public.mw_saves;
begin
  if p_code is null or p_code !~ '^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$' then raise exception 'Ungültiger Code'; end if;
  select * into r from public.mw_saves where key_hash = encode(extensions.digest('mw-cloud:' || p_code, 'sha256'), 'hex');
  if not found then return null; end if;
  return jsonb_build_object('data', r.data, 'updated', r.updated_at);
end;
$$;

-- ---------- Tauschen ----------
create table if not exists public.mw_trades (
  code        text primary key,
  offerer     uuid not null,
  offer       jsonb not null,
  taker       uuid,
  taken       jsonb,
  status      text not null default 'open',     -- open, done, collected, cancelled
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.mw_trades enable row level security;
revoke all on public.mw_trades from anon, authenticated;
create index if not exists mw_trades_offerer_idx on public.mw_trades (offerer, status);

-- Spieler prüfen (Identität aus der Rangliste)
create or replace function public.mw_check_player(p_player uuid, p_secret text) returns text
language plpgsql stable set search_path = public, extensions as $$
declare n text;
begin
  select name into n from public.mw_leaderboard
  where player_id = p_player and secret_hash = encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex');
  if n is null then raise exception 'Unbekannter Spieler'; end if;
  return n;
end;
$$;
revoke execute on function public.mw_check_player(uuid, text) from public, anon, authenticated;

-- Monster-Daten säubern: nur bekannte Arten, Level 1–100
create or replace function public.mw_clean_monster(p jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare sp text := p ->> 'species'; lv int;
begin
  if sp is null or not (sp = any (array['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin',
     'pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','glimmraupe','funkenfalter','zitterigel','donnerigel',
     'wolkenschaf','teichkroet','schleimschneck','rankennatter','hornkaefer','kieselkatz','felsbrock','sturmfalke','glutferkel',
     'glutkeiler','flockenrobbe','gletscherrobbe','raureiffuchs','schattling','mondflatter'])) then
    raise exception 'Ungültiges Monster';
  end if;
  begin lv := (p ->> 'level')::int; exception when others then lv := null; end;
  if lv is null or lv < 1 or lv > 100 then raise exception 'Ungültiges Level'; end if;
  return jsonb_build_object('species', sp, 'level', lv, 'shiny', coalesce((p ->> 'shiny')::boolean, false));
end;
$$;
revoke execute on function public.mw_clean_monster(jsonb) from public, anon, authenticated;

create or replace function public.mw_trade_create(p_player uuid, p_secret text, p_mon jsonb) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text; m jsonb; i int; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  perform public.mw_check_player(p_player, p_secret);
  m := public.mw_clean_monster(p_mon);
  if (select count(*) from public.mw_trades where offerer = p_player and status in ('open', 'done')) >= 5 then
    raise exception 'Du hast schon 5 offene Tausch-Angebote';
  end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.mw_trades where code = c);
  end loop;
  insert into public.mw_trades (code, offerer, offer) values (c, p_player, m);
  return c;
end;
$$;

-- Angebot ansehen (ohne geheime Daten)
create or replace function public.mw_trade_view(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t public.mw_trades; n text;
begin
  select * into t from public.mw_trades where code = upper(trim(p_code));
  if not found then return null; end if;
  select name into n from public.mw_leaderboard where player_id = t.offerer;
  return jsonb_build_object('offer', t.offer, 'from', coalesce(n, '?'), 'status',
    case when t.status = 'open' and t.created_at < now() - interval '7 days' then 'expired' else t.status end);
end;
$$;

-- Angebot annehmen: eigenes Monster geben, angebotenes Monster bekommen
create or replace function public.mw_trade_accept(p_player uuid, p_secret text, p_code text, p_mon jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t public.mw_trades; m jsonb;
begin
  perform public.mw_check_player(p_player, p_secret);
  m := public.mw_clean_monster(p_mon);
  select * into t from public.mw_trades where code = upper(trim(p_code)) for update;
  if not found then raise exception 'Code nicht gefunden'; end if;
  if t.offerer = p_player then raise exception 'Das ist dein eigenes Angebot'; end if;
  if t.status <> 'open' or t.created_at < now() - interval '7 days' then raise exception 'Dieses Angebot ist nicht mehr verfügbar'; end if;
  update public.mw_trades set taker = p_player, taken = m, status = 'done', updated_at = now() where code = t.code;
  return t.offer;
end;
$$;

-- Eigenes Angebot prüfen: wenn getauscht, Monster abholen (nur einmal)
create or replace function public.mw_trade_collect(p_player uuid, p_secret text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t public.mw_trades; n text;
begin
  perform public.mw_check_player(p_player, p_secret);
  select * into t from public.mw_trades where code = upper(trim(p_code)) and offerer = p_player for update;
  if not found then return jsonb_build_object('status', 'unknown'); end if;
  if t.status = 'done' then
    update public.mw_trades set status = 'collected', updated_at = now() where code = t.code;
    select name into n from public.mw_leaderboard where player_id = t.taker;
    return jsonb_build_object('status', 'done', 'mon', t.taken, 'from', coalesce(n, '?'));
  end if;
  if t.status = 'open' and t.created_at < now() - interval '7 days' then return jsonb_build_object('status', 'expired'); end if;
  return jsonb_build_object('status', t.status);
end;
$$;

-- Eigenes, noch offenes Angebot zurückziehen
create or replace function public.mw_trade_cancel(p_player uuid, p_secret text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t public.mw_trades;
begin
  perform public.mw_check_player(p_player, p_secret);
  select * into t from public.mw_trades where code = upper(trim(p_code)) and offerer = p_player for update;
  if not found then raise exception 'Angebot nicht gefunden'; end if;
  if t.status <> 'open' then raise exception 'Das Angebot wurde schon angenommen'; end if;
  update public.mw_trades set status = 'cancelled', updated_at = now() where code = t.code;
  return t.offer;
end;
$$;

revoke execute on function public.mw_cloud_save(text, jsonb) from public;
revoke execute on function public.mw_cloud_load(text) from public;
revoke execute on function public.mw_trade_create(uuid, text, jsonb) from public;
revoke execute on function public.mw_trade_view(text) from public;
revoke execute on function public.mw_trade_accept(uuid, text, text, jsonb) from public;
revoke execute on function public.mw_trade_collect(uuid, text, text) from public;
revoke execute on function public.mw_trade_cancel(uuid, text, text) from public;
grant execute on function public.mw_cloud_save(text, jsonb) to anon, authenticated;
grant execute on function public.mw_cloud_load(text) to anon, authenticated;
grant execute on function public.mw_trade_create(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.mw_trade_view(text) to anon, authenticated;
grant execute on function public.mw_trade_accept(uuid, text, text, jsonb) to anon, authenticated;
grant execute on function public.mw_trade_collect(uuid, text, text) to anon, authenticated;
grant execute on function public.mw_trade_cancel(uuid, text, text) to anon, authenticated;

-- ---------- Härtung (Sicherheitsprüfung) ----------
-- 8-stellige Codes aus kryptografischem Zufall, Tageslimits, Aufräumen alter Tausche
create index if not exists mw_trades_taker_idx on public.mw_trades (taker, updated_at);

create or replace function public.mw_trade_create(p_player uuid, p_secret text, p_mon jsonb) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text; m jsonb; i int; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea;
begin
  perform public.mw_check_player(p_player, p_secret);
  m := public.mw_clean_monster(p_mon);
  if (select count(*) from public.mw_trades where offerer = p_player and status in ('open', 'done')) >= 5 then
    raise exception 'Du hast schon 5 offene Tausch-Angebote';
  end if;
  if (select count(*) from public.mw_trades where offerer = p_player and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Zu viele Tausch-Angebote heute';
  end if;
  loop
    b := extensions.gen_random_bytes(8); c := '';
    for i in 0..7 loop c := c || substr(alphabet, 1 + (get_byte(b, i) % 32), 1); end loop;
    exit when not exists (select 1 from public.mw_trades where code = c);
  end loop;
  insert into public.mw_trades (code, offerer, offer) values (c, p_player, m);
  return c;
end;
$$;

create or replace function public.mw_trade_accept(p_player uuid, p_secret text, p_code text, p_mon jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare t public.mw_trades; m jsonb;
begin
  perform public.mw_check_player(p_player, p_secret);
  m := public.mw_clean_monster(p_mon);
  if (select count(*) from public.mw_trades where taker = p_player and updated_at > now() - interval '1 day') >= 20 then
    raise exception 'Zu viele Tausche heute. Versuch es morgen wieder.';
  end if;
  select * into t from public.mw_trades where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) for update;
  if not found then raise exception 'Code nicht gefunden'; end if;
  if t.offerer = p_player then raise exception 'Das ist dein eigenes Angebot'; end if;
  if t.status <> 'open' or t.created_at < now() - interval '7 days' then raise exception 'Dieses Angebot ist nicht mehr verfügbar'; end if;
  update public.mw_trades set taker = p_player, taken = m, status = 'done', updated_at = now() where code = t.code;
  return t.offer;
end;
$$;

create or replace function public.mw_trade_view(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare t public.mw_trades; n text;
begin
  select * into t from public.mw_trades where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if not found then return null; end if;
  select name into n from public.mw_leaderboard where player_id = t.offerer;
  return jsonb_build_object('offer', t.offer, 'from', coalesce(n, '?'), 'status',
    case when t.status = 'open' and t.created_at < now() - interval '7 days' then 'expired' else t.status end);
end;
$$;

create or replace function public.mw_trade_cleanup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.mw_trades where status in ('collected', 'cancelled') and updated_at < now() - interval '30 days';
  return new;
end;
$$;
revoke execute on function public.mw_trade_cleanup() from public, anon, authenticated;
drop trigger if exists mw_trades_cleanup on public.mw_trades;
create trigger mw_trades_cleanup after insert on public.mw_trades for each statement execute function public.mw_trade_cleanup();

-- ---------- 16 neue Arten (Prototyp 0.9) ----------
create or replace function public.mw_clean_monster(p jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare sp text := p ->> 'species'; lv int;
begin
  if sp is null or not (sp = any (array['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin',
     'pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','glimmraupe','funkenfalter','zitterigel','donnerigel',
     'wolkenschaf','teichkroet','schleimschneck','rankennatter','hornkaefer','kieselkatz','felsbrock','sturmfalke','glutferkel',
     'glutkeiler','flockenrobbe','gletscherrobbe','raureiffuchs','schattling','mondflatter',
     'flossling','wellenhai','sumpflurch','pingeis','kaiserpingeis','kristallis','kaktling','eichhorni','rindenbaer','florelle',
     'sandskorp','felsbock','maulwurz','magmolch','irrlicht','sturmling','laternfisch',
     'knospling','rosenwacht','kleeotter','kleehain','zapfenzwerg','tannengroll','orchidechse','birkengeist',
     'beerenmops','farnwiesel','aschefloh','ascheklaue','funkenmarder','brandmarder','kohlenkrabbe','schmelzkrabbe',
     'sonnenskink','glutgeier','ofenmaus','fackelfant','tropfenkoala','flutkoala','perlnudel','perlwyrm',
     'muschelkind','riffpanzer','quellpanda','schaumrochen','seifenqualle','schilfente','seidenpunkt','seidenschwinge',
     'lackameise','panzerameise','blattzikade','chorzikade','glanzlibelle','tropfenspinne','bernsteinlaus','moosmantis',
     'granithamster','granitkoloss','kieselschuppe','basaltwall','quarzkitz','quarzgeweih','sandgolem','obsidianeule',
     'marmormaul','dornfossil','windspatz','wirbelfeder','wolkendachs','himmelsdachs','papierdrache','fahnenwyrm',
     'mondkauz','segelmaki','nimbusgeist','luftkrake','voltmaus','voltknall','spulenmolch','induktivyrm',
     'stromhase','blitzlaeufer','lampenfrosch','funkenkoi','akkuwicht','magnetkrabb','schneemaus','frostnager',
     'eissprotte','schollenwyrm','frostluchs','gletscherluchs','hagelhirsch','polarmotte','reifpanda','eiskiesel',
     'sumpfknolle','morastwacht','moorlampion','moorkron','korallich','korallenhain','algenhund','nebelpilz',
     'wuestenrose','glowfarn','sternwelpe','kosmowacht','kristallgreif','prismagreif','mondhorn','nachtgalopp',
     'sonnenphoenix','felswyvern','polarwyrm','donnerrabe'])) then
    raise exception 'Ungültiges Monster';
  end if;
  begin lv := (p ->> 'level')::int; exception when others then lv := null; end;
  if lv is null or lv < 1 or lv > 100 then raise exception 'Ungültiges Level'; end if;
  return jsonb_build_object('species', sp, 'level', lv, 'shiny', coalesce((p ->> 'shiny')::boolean, false));
end;
$$;
revoke execute on function public.mw_clean_monster(jsonb) from public, anon, authenticated;
