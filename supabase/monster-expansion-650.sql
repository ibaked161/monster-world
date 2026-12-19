-- Monster World: Erweiterung auf 650 Arten (649 fangbare).
-- Einmalig im Supabase SQL Editor ausführen. Bestehende Daten bleiben erhalten.
-- Nur Funktionsdefinitionen werden ersetzt, keine Tabellen oder Spielstände gelöscht.
begin;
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
     'sonnenphoenix','felswyvern','polarwyrm','donnerrabe',
     'mw151','mw152','mw153','mw154','mw155','mw156','mw157','mw158','mw159','mw160','mw161','mw162','mw163','mw164','mw165','mw166','mw167','mw168','mw169','mw170',
     'mw171','mw172','mw173','mw174','mw175','mw176','mw177','mw178','mw179','mw180','mw181','mw182','mw183','mw184','mw185','mw186','mw187','mw188','mw189','mw190',
     'mw191','mw192','mw193','mw194','mw195','mw196','mw197','mw198','mw199','mw200','mw201','mw202','mw203','mw204','mw205','mw206','mw207','mw208','mw209','mw210',
     'mw211','mw212','mw213','mw214','mw215','mw216','mw217','mw218','mw219','mw220','mw221','mw222','mw223','mw224','mw225','mw226','mw227','mw228','mw229','mw230',
     'mw231','mw232','mw233','mw234','mw235','mw236','mw237','mw238','mw239','mw240','mw241','mw242','mw243','mw244','mw245','mw246','mw247','mw248','mw249','mw250',
     'mw251','mw252','mw253','mw254','mw255','mw256','mw257','mw258','mw259','mw260','mw261','mw262','mw263','mw264','mw265','mw266','mw267','mw268','mw269','mw270',
     'mw271','mw272','mw273','mw274','mw275','mw276','mw277','mw278','mw279','mw280','mw281','mw282','mw283','mw284','mw285','mw286','mw287','mw288','mw289','mw290',
     'mw291','mw292','mw293','mw294','mw295','mw296','mw297','mw298','mw299','mw300','mw301','mw302','mw303','mw304','mw305','mw306','mw307','mw308','mw309','mw310',
     'mw311','mw312','mw313','mw314','mw315','mw316','mw317','mw318','mw319','mw320','mw321','mw322','mw323','mw324','mw325','mw326','mw327','mw328','mw329','mw330',
     'mw331','mw332','mw333','mw334','mw335','mw336','mw337','mw338','mw339','mw340','mw341','mw342','mw343','mw344','mw345','mw346','mw347','mw348','mw349','mw350',
     'mw351','mw352','mw353','mw354','mw355','mw356','mw357','mw358','mw359','mw360','mw361','mw362','mw363','mw364','mw365','mw366','mw367','mw368','mw369','mw370',
     'mw371','mw372','mw373','mw374','mw375','mw376','mw377','mw378','mw379','mw380','mw381','mw382','mw383','mw384','mw385','mw386','mw387','mw388','mw389','mw390',
     'mw391','mw392','mw393','mw394','mw395','mw396','mw397','mw398','mw399','mw400','mw401','mw402','mw403','mw404','mw405','mw406','mw407','mw408','mw409','mw410',
     'mw411','mw412','mw413','mw414','mw415','mw416','mw417','mw418','mw419','mw420','mw421','mw422','mw423','mw424','mw425','mw426','mw427','mw428','mw429','mw430',
     'mw431','mw432','mw433','mw434','mw435','mw436','mw437','mw438','mw439','mw440','mw441','mw442','mw443','mw444','mw445','mw446','mw447','mw448','mw449','mw450',
     'mw451','mw452','mw453','mw454','mw455','mw456','mw457','mw458','mw459','mw460','mw461','mw462','mw463','mw464','mw465','mw466','mw467','mw468','mw469','mw470',
     'mw471','mw472','mw473','mw474','mw475','mw476','mw477','mw478','mw479','mw480','mw481','mw482','mw483','mw484','mw485','mw486','mw487','mw488','mw489','mw490',
     'mw491','mw492','mw493','mw494','mw495','mw496','mw497','mw498','mw499','mw500','mw501','mw502','mw503','mw504','mw505','mw506','mw507','mw508','mw509','mw510',
     'mw511','mw512','mw513','mw514','mw515','mw516','mw517','mw518','mw519','mw520','mw521','mw522','mw523','mw524','mw525','mw526','mw527','mw528','mw529','mw530',
     'mw531','mw532','mw533','mw534','mw535','mw536','mw537','mw538','mw539','mw540','mw541','mw542','mw543','mw544','mw545','mw546','mw547','mw548','mw549','mw550',
     'mw551','mw552','mw553','mw554','mw555','mw556','mw557','mw558','mw559','mw560','mw561','mw562','mw563','mw564','mw565','mw566','mw567','mw568','mw569','mw570',
     'mw571','mw572','mw573','mw574','mw575','mw576','mw577','mw578','mw579','mw580','mw581','mw582','mw583','mw584','mw585','mw586','mw587','mw588','mw589','mw590',
     'mw591','mw592','mw593','mw594','mw595','mw596','mw597','mw598','mw599','mw600','mw601','mw602','mw603','mw604','mw605','mw606','mw607','mw608','mw609','mw610',
     'mw611','mw612','mw613','mw614','mw615','mw616','mw617','mw618','mw619','mw620','mw621','mw622','mw623','mw624','mw625','mw626','mw627','mw628','mw629','mw630',
     'mw631','mw632','mw633','mw634','mw635','mw636','mw637','mw638','mw639','mw640','mw641','mw642','mw643','mw644','mw645','mw646','mw647','mw648','mw649','mw650'])) then
    raise exception 'Ungültiges Monster';
  end if;
  begin lv := (p ->> 'level')::int; exception when others then lv := null; end;
  if lv is null or lv < 1 or lv > 100 then raise exception 'Ungültiges Level'; end if;
  return jsonb_build_object('species', sp, 'level', lv, 'shiny', coalesce((p ->> 'shiny')::boolean, false));
end;
$$;
revoke execute on function public.mw_clean_monster(jsonb) from public, anon, authenticated;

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
    f := least(p_fights, 300); c := least(p_caught, f, 650); w := least(p_wins, f);
    s := least(p_species, c + 1, 649); p := least(p_places, 30);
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
  s := greatest(r.species, least(p_species, r.species + 2 + floor(secs / 20)::int, c + 1, 649));
  p := greatest(r.places, least(p_places, r.places + 1 + floor(secs / 20)::int));

  update public.mw_leaderboard set caught = c, fights = f, wins = w, species = s, places = p, updated_at = now()
  where player_id = p_player;
end;
$$;
revoke execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) from public;
grant execute on function public.mw_submit(uuid, text, text, text, integer, integer, integer, integer, integer) to anon, authenticated;
commit;

