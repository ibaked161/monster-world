-- Neue Fusionsart für Tausch-/Ranglisten-Backend.
insert into public.mw_species (id) values ('gluthain') on conflict do nothing;
