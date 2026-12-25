-- Acht mythische Weedmons aus Nachtgrund: im Supabase SQL Editor ausführen.
insert into public.mw_species (id)
select 'mx' || lpad(g::text, 4, '0') from generate_series(2559, 2566) g
on conflict do nothing;
