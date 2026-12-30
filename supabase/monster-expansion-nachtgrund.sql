-- 150 mythische Nachtgrund-Weedmons: bereits ausgeführt (Supabase).
insert into public.mw_species (id)
select 'mx' || lpad(g::text, 4, '0') from generate_series(2567, 2716) g
on conflict do nothing;
