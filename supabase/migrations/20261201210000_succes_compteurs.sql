-- P1 — Compteurs de la cité (barre du haut) et Succès (médailles).
-- Les compteurs sont des totaux anonymes. Les succès sont des données, comme les objectifs :
-- le serveur déduit de ce que le joueur a fait s'il les a mérités, avec leur date. Ils ne
-- donnent aucun argent (l'équilibre de l'économie n'est pas réglé).

-- 1. Compteurs --------------------------------------------------------------------------------
-- Inscrits : comptes. Actifs : connectés au moins une fois depuis 7 jours. Connectés : présents
-- depuis moins d'une heure (même règle que la Place publique). Totaux seulement : aucun nom.
create function public.city_counts()
returns table (registered bigint, active bigint, online bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.accounts),
         (select count(*) from public.character_presence p
          join public.characters c on c.id = p.character_id
          where c.kind = 'player' and c.status = 'active'
            and p.seen_at > now() - interval '7 days'),
         (select count(*) from public.character_presence p
          join public.characters c on c.id = p.character_id
          where c.kind = 'player' and c.status = 'active'
            and p.seen_at > now() - interval '1 hour')
  where auth.uid() is not null
$$;

-- 2. Succès ---------------------------------------------------------------------------------------
create table public.achievements (
  key text primary key,
  tier text not null check (tier in ('bronze', 'silver', 'gold')),
  target bigint not null check (target > 0),
  sort_order integer not null
);
alter table public.achievements enable row level security;
comment on table public.achievements is 'Médailles. La mesure de chacune est dans private.achievement_value ; target est la valeur à atteindre.';
insert into public.achievements (key, tier, target, sort_order) values
  ('first_steps', 'bronze', 7, 1),
  ('saver', 'bronze', 10000, 2),
  ('wealthy', 'silver', 50000, 3),
  ('tycoon', 'gold', 250000, 4),
  ('hard_worker', 'bronze', 7, 5),
  ('veteran', 'silver', 30, 6),
  ('merchant', 'bronze', 5, 7),
  ('settled', 'bronze', 7, 8),
  ('friendly', 'bronze', 10, 9),
  ('popular', 'silver', 10, 10),
  ('chronicler', 'bronze', 5, 11),
  ('commentator', 'bronze', 3, 12);

create table public.character_achievements (
  character_id uuid not null references public.characters (id) on delete cascade,
  achievement_key text not null references public.achievements (key),
  unlocked_at timestamptz not null default now(),
  primary key (character_id, achievement_key)
);
alter table public.character_achievements enable row level security;
create index character_achievements_key_idx on public.character_achievements (achievement_key);

-- Valeur mesurée pour un succès (à comparer à sa cible).
create function private.achievement_value(p_character_id uuid, p_key text)
returns bigint
language sql
stable
set search_path = ''
as $$
  select case p_key
    when 'first_steps' then (select count(*) from public.character_objectives d
                             where d.character_id = p_character_id)
    when 'saver' then private.balance(p_character_id)
    when 'wealthy' then private.balance(p_character_id)
    when 'tycoon' then private.balance(p_character_id)
    when 'hard_worker' then (select count(*) from public.journal_entries j
                             where j.character_id = p_character_id and j.type = 'salary')
    when 'veteran' then (select count(*) from public.journal_entries j
                         where j.character_id = p_character_id and j.type = 'salary')
    when 'merchant' then (select count(*) from public.service_sales s
                          where s.provider_id = p_character_id)
    when 'settled' then (select count(*) from public.journal_entries j
                         where j.character_id = p_character_id and j.type = 'rent')
    when 'friendly' then (select count(*) from public.interactions i
                          where i.sender_id = p_character_id)
    when 'popular' then (select count(*) from public.interactions i
                         where i.receiver_id = p_character_id)
    when 'chronicler' then (select count(*) from public.journal_entries j
                            where j.character_id = p_character_id and j.type = 'note')
    when 'commentator' then (select count(*) from public.profile_comments k
                             where k.author_id = p_character_id)
    else 0
  end
$$;

-- Enregistre les succès nouvellement mérités.
create function private.sync_achievements(p_character_id uuid)
returns void
language sql
set search_path = ''
as $$
  insert into public.character_achievements (character_id, achievement_key)
  select p_character_id, a.key from public.achievements a
  where private.achievement_value(p_character_id, a.key) >= a.target
  on conflict do nothing
$$;

-- Les succès du joueur : valeur actuelle (plafonnée à la cible), cible, date d'obtention.
create function public.achievements_state(p_character_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  perform private.sync_achievements(p_character_id);
  return jsonb_build_object(
    'unlocked', (select count(*) from public.character_achievements d
                 where d.character_id = p_character_id),
    'total', (select count(*) from public.achievements),
    'achievements', (select jsonb_agg(jsonb_build_object(
        'key', a.key, 'tier', a.tier, 'target', a.target,
        'value', least(private.achievement_value(p_character_id, a.key), a.target),
        'unlocked_at', d.unlocked_at) order by a.sort_order)
      from public.achievements a
      left join public.character_achievements d
        on d.achievement_key = a.key and d.character_id = p_character_id));
end;
$$;

-- 3. Journal de bord ---------------------------------------------------------------------------------
insert into public.journal_event_types (key, category, sort_order) values ('achievement', 'life', 18);

create function private.journal_achievement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.character_id, 'achievement',
    jsonb_build_object('achievement', new.achievement_key), null, new.unlocked_at);
  return new;
end;
$$;
create trigger character_achievements_journal after insert on public.character_achievements
  for each row execute function private.journal_achievement();

-- 4. Le signal de présence tient aussi les succès à jour ---------------------------------------------------
create or replace function public.touch_presence(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_presence (character_id) values (p_character_id)
  on conflict (character_id) do update set seen_at = now();
  perform private.sync_objectives(p_character_id);
  perform private.sync_achievements(p_character_id);
end;
$$;

-- 5. Droits ------------------------------------------------------------------------------------------------------
revoke all on public.achievements, public.character_achievements from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.city_counts(), public.achievements_state(uuid),
  public.touch_presence(uuid) from public, anon, authenticated;
grant execute on function public.city_counts(), public.achievements_state(uuid),
  public.touch_presence(uuid) to authenticated;
