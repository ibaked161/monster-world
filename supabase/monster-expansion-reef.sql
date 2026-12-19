-- Weedmon: 90 Wasser-Weedmons aus wiederverwendeter Meeresgrafik. Einmalig im Supabase SQL Editor ausführen.
-- Bestehende Daten bleiben unverändert; die Artenliste ist abwärtskompatibel.
begin;
-- Monster World: Liste aller tauschbaren Arten (alle außer Bossen).
-- Ersetzt die alte feste Liste in mw_clean_monster (tausch-und-cloud.sql)
-- und die Obergrenze 49 Arten in mw_submit (rangliste.sql).
-- Bei neuen Arten: neue IDs in public.mw_species eintragen (tests/species-sql.test.cjs prüft das).

create table if not exists public.mw_species (id text primary key);
alter table public.mw_species enable row level security;
revoke all on public.mw_species from anon, authenticated;

-- 149 benannte Arten + mw151–mw650 + mx0001–mx2416 (insgesamt 3065)
insert into public.mw_species (id)
select unnest(array['leafenn','glutling','blubbi','honigwirr','pilzknirps','mooskrabb','daemmerflaum','minzhopp','hainfenn','glutdrak','blubbon','pilzmeister','honigfuerstin','zitterigel','donnerigel','flockenrobbe','gletscherrobbe','kieselkatz','wolkenschaf','teichkroet','rankennatter','glutferkel','glutkeiler','raureiffuchs','sturmfalke','hornkaefer','felsbrock','schleimschneck','glimmraupe','funkenfalter','schattling','mondflatter','flossling','wellenhai','pingeis','kaiserpingeis','kaktling','sandskorp','sumpflurch','eichhorni','rindenbaer','felsbock','maulwurz','irrlicht','magmolch','sturmling','kristallis','florelle','laternfisch','knospling','rosenwacht','kleeotter','kleehain','zapfenzwerg','tannengroll','orchidechse','birkengeist','beerenmops','farnwiesel','aschefloh','ascheklaue','funkenmarder','brandmarder','kohlenkrabbe','schmelzkrabbe','sonnenskink','glutgeier','ofenmaus','fackelfant','tropfenkoala','flutkoala','perlnudel','perlwyrm','muschelkind','riffpanzer','quellpanda','schaumrochen','seifenqualle','schilfente','seidenpunkt','seidenschwinge','lackameise','panzerameise','blattzikade','chorzikade','glanzlibelle','tropfenspinne','bernsteinlaus','moosmantis','granithamster','granitkoloss','kieselschuppe','basaltwall','quarzkitz','quarzgeweih','sandgolem','obsidianeule','marmormaul','dornfossil','windspatz','wirbelfeder','wolkendachs','himmelsdachs','papierdrache','fahnenwyrm','mondkauz','segelmaki','nimbusgeist','luftkrake','voltmaus','voltknall','spulenmolch','induktivyrm','stromhase','blitzlaeufer','lampenfrosch','funkenkoi','akkuwicht','magnetkrabb','schneemaus','frostnager','eissprotte','schollenwyrm','frostluchs','gletscherluchs','hagelhirsch','polarmotte','reifpanda','eiskiesel','sumpfknolle','morastwacht','moorlampion','moorkron','korallich','korallenhain','algenhund','nebelpilz','wuestenrose','glowfarn','sternwelpe','kosmowacht','kristallgreif','prismagreif','mondhorn','nachtgalopp','sonnenphoenix','felswyvern','polarwyrm','donnerrabe'])
union all select 'mw' || g from generate_series(151, 650) g
union all select 'mx' || lpad(g::text, 4, '0') from generate_series(1, 2416) g
on conflict do nothing;

create or replace function public.mw_clean_monster(p jsonb)
 returns jsonb language plpgsql stable set search_path to 'public'
as $function$
declare sp text := p ->> 'species'; lv int;
begin
  if sp is null or not exists (select 1 from public.mw_species where id = sp) then
    raise exception 'Ungültiges Monster';
  end if;
  begin lv := (p ->> 'level')::int; exception when others then lv := null; end;
  if lv is null or lv < 1 or lv > 250 then raise exception 'Ungültiges Level'; end if;
  return jsonb_build_object('species', sp, 'level', lv, 'shiny', coalesce((p ->> 'shiny')::boolean, false));
end;
$function$;
revoke all on function public.mw_clean_monster(jsonb) from public, anon, authenticated;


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
    f := least(p_fights, 300); c := least(p_caught, f, (select count(*) + 1 from public.mw_species)); w := least(p_wins, f);
    s := least(p_species, c + 1, (select count(*) from public.mw_species)); p := least(p_places, 30);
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
  s := greatest(r.species, least(p_species, r.species + 2 + floor(secs / 20)::int, c + 1, (select count(*) from public.mw_species)));
  p := greatest(r.places, least(p_places, r.places + 1 + floor(secs / 20)::int));

  update public.mw_leaderboard set caught = c, fights = f, wins = w, species = s, places = p, updated_at = now()
  where player_id = p_player;
end;
$$;
revoke execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) from public;
grant execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) to anon, authenticated;

commit;
