-- 50 neue Meteor-Weedmons; einmal im Supabase SQL Editor ausführen.
-- Bestehende Arten, Cloud-Spielstände und Tauschdaten bleiben unverändert.
begin;
insert into public.mw_species (id)
select 'mx' || lpad(g::text, 4, '0') from generate_series(2417, 2466) g
on conflict do nothing;
commit;
