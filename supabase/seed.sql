-- Réglages de départ (aucune donnée personnelle). Peut être relancé sans risque.
insert into public.game_config (key, version, value, description) values
  ('world.start_year', 1, '2150', 'Année de départ de la cité.'),
  ('time.real_days_per_year', 1, '3', 'Nombre de jours réels pour une année de jeu.'),
  ('character.starting_age', 1, '18', 'Âge d''un nouveau personnage.')
on conflict (key, version) do nothing;
