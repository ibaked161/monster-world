-- Monster World: Liste aller tauschbaren Arten (alle außer Bossen).
-- Ersetzt die alte feste Liste in mw_clean_monster (tausch-und-cloud.sql)
-- und die Obergrenze 49 Arten in mw_submit (rangliste.sql).
-- Bei neuen Arten: neue IDs in public.mw_species eintragen (tests/species-sql.test.cjs prüft das).

create table if not exists public.mw_species (id text primary key);
alter table public.mw_species enable row level security;
revoke all on public.mw_species from anon, authenticated;

-- 277 benannte Arten + mw151–mw650 + mx0001–mx2466 (insgesamt 3243)
insert into public.mw_species (id)
select unnest(array['gluthain','leafenn','glutling','blubbi','honigwirr','pilzknirps','mooskrabb','daemmerflaum','minzhopp','hainfenn','glutdrak','blubbon','pilzmeister','honigfuerstin','zitterigel','donnerigel','flockenrobbe','gletscherrobbe','kieselkatz','wolkenschaf','teichkroet','rankennatter','glutferkel','glutkeiler','raureiffuchs','sturmfalke','hornkaefer','felsbrock','schleimschneck','glimmraupe','funkenfalter','schattling','mondflatter','flossling','wellenhai','pingeis','kaiserpingeis','kaktling','sandskorp','sumpflurch','eichhorni','rindenbaer','felsbock','maulwurz','irrlicht','magmolch','sturmling','kristallis','florelle','laternfisch','knospling','rosenwacht','kleeotter','kleehain','zapfenzwerg','tannengroll','orchidechse','birkengeist','beerenmops','farnwiesel','aschefloh','ascheklaue','funkenmarder','brandmarder','kohlenkrabbe','schmelzkrabbe','sonnenskink','glutgeier','ofenmaus','fackelfant','tropfenkoala','flutkoala','perlnudel','perlwyrm','muschelkind','riffpanzer','quellpanda','schaumrochen','seifenqualle','schilfente','seidenpunkt','seidenschwinge','lackameise','panzerameise','blattzikade','chorzikade','glanzlibelle','tropfenspinne','bernsteinlaus','moosmantis','granithamster','granitkoloss','kieselschuppe','basaltwall','quarzkitz','quarzgeweih','sandgolem','obsidianeule','marmormaul','dornfossil','windspatz','wirbelfeder','wolkendachs','himmelsdachs','papierdrache','fahnenwyrm','mondkauz','segelmaki','nimbusgeist','luftkrake','voltmaus','voltknall','spulenmolch','induktivyrm','stromhase','blitzlaeufer','lampenfrosch','funkenkoi','akkuwicht','magnetkrabb','schneemaus','frostnager','eissprotte','schollenwyrm','frostluchs','gletscherluchs','hagelhirsch','polarmotte','reifpanda','eiskiesel','sumpfknolle','morastwacht','moorlampion','moorkron','korallich','korallenhain','algenhund','nebelpilz','wuestenrose','glowfarn','sternwelpe','kosmowacht','kristallgreif','prismagreif','mondhorn','nachtgalopp','sonnenphoenix','felswyvern','polarwyrm','donnerrabe','moospanzer','daemmerkrone','minzspringer','sturmwidder','sumpftitan','kristallschneck','rankenkaiser','saphirhorn','granitpanther','felsgigant','sturmkaiserfalke','frostjaeger','schattenfuerst','eklipsenflatter','korallenaxol','eisprismatitan','dornenkoloss','eichelwacht','waldurbaer','bluetenkaiserin','goldskorpion','gipfelbock','minenmaul','lavadrakon','seelenbrand','gewittergroll','abgrundlaterne','orchidrache','birkenkoenig','beerenwacht','farnjaeger','solarvaran','aschenkaiser','schmelzhamster','magmamammut','lotuswaechter','brandungsmanta','perlenschimmer','schilfprinz','prismenlibelle','orbtarantel','bernsteinkoenig','moosklinge','duenenkoloss','obsidiankauz','marmorburg','spiralfossar','mondorakel','segelstreifer','nimbusvulpin','wirbelpolyp','donnerkroete','blitzkarpfen','reaktorkaefer','polkrabbe','eisgeweih','auroramotte','reifschweif','gletscherkern','tangwaechter','nebelmyzel','wuestenrosenpanzer','leuchtfarnwyrm','heliophoenix','bergdrakon','kristallwyvern','gewitterkralle','rankenflitzer','dornbollwerk','keimfalter','laubsaenger','honigregent','punktgigant','gruenspiral','keimkoloss','pilzfuerst','glockenbluete','nusshueter','farnphantom','hornbaron','klingensichel','seidenorakel','dornarachne','laubadler','teichkoenig','bluetenwandler','sakurahirsch','flammensalam','basaltkroete','granithase','glutwirbel','flammengreif','basaltnashorn','kohleschere','rubinbollwerk','runentitan','ignidrache','fenninferno','schieferfestung','lavakronbock','vulkanwacht','glutsperberfuerst','rubinkrater','bohrpanzer','rubinstegor','glutrunengolem','vulkanschwinge','felszangenlord','lavastachler','magmabueffel','granitrammer','klippenzerber','infernostier','wellenfuerst','frostimperator','perlenregent','azurmeduse','riffkroner','korallentitan','frostaxolwyrm','goldfinn','stachelkugel','reifkaiser','riffhairoyal','narwalkoenig','sternenmantarochen','azurkalmar'])
union all select 'mw' || g from generate_series(151, 650) g
union all select 'mx' || lpad(g::text, 4, '0') from generate_series(1, 2466) g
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

-- In mw_submit: Obergrenze der Arten jetzt (select count(*) from public.mw_species) statt 49.

