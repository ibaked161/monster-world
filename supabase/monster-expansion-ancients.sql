-- 42 Arten aus sieben legendären Entwicklungsfamilien: im Supabase SQL Editor ausführen.
insert into public.mw_species (id)
select 'mx' || lpad(g::text, 4, '0') from generate_series(2517, 2558) g
on conflict do nothing;
