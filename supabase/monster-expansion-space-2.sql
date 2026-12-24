-- 50 neue Weltraum-Weedmons: Im Supabase SQL Editor ausführen.
insert into public.mw_species (id)
select 'mx' || lpad(g::text, 4, '0') from generate_series(2467, 2516) g
on conflict do nothing;
