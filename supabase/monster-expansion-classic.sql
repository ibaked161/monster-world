-- 27 neue Entwicklungsformen der ursprünglichen Weedmons. Im Supabase SQL Editor ausführen.
-- Bestehende Arten, Cloud-Spielstände und Tauschdaten bleiben unverändert.
begin;
insert into public.mw_species (id)
select unnest(array['moospanzer','daemmerkrone','minzspringer','sturmwidder','sumpftitan','kristallschneck','rankenkaiser','saphirhorn','granitpanther','felsgigant','sturmkaiserfalke','frostjaeger','schattenfuerst','eklipsenflatter','korallenaxol','eisprismatitan','dornenkoloss','eichelwacht','waldurbaer','bluetenkaiserin','goldskorpion','gipfelbock','minenmaul','lavadrakon','seelenbrand','gewittergroll','abgrundlaterne'])
on conflict do nothing;
commit;
