-- P1 — Besoins vitaux : calculés à la demande, actions validées par le serveur.
-- Les besoins baissent avec le temps réel, sans coma ni mort (prévus en P2).

-- 1. Réglages ------------------------------------------------------------------
create table public.need_types (
  key text primary key,
  sort_order integer not null,
  initial_value numeric not null check (initial_value between 0 and 100),
  decay_per_hour numeric not null check (decay_per_hour >= 0),
  low_below numeric not null check (low_below between 0 and 100)
);
alter table public.need_types enable row level security;
comment on table public.need_types is 'Besoins vitaux et leur baisse par heure réelle. Équilibrage modifiable sans redéploiement.';

insert into public.need_types (key, sort_order, initial_value, decay_per_hour, low_below) values
  ('energy', 1, 80, 3, 30),
  ('satiety', 2, 70, 4, 30),
  ('hygiene', 3, 85, 2, 30),
  ('morale', 4, 70, 1, 30),
  -- La santé ne baisse pas encore : ses causes viendront avec la suite du jeu.
  ('health', 5, 100, 0, 30);

create table public.need_actions (
  key text primary key,
  sort_order integer not null,
  cooldown_minutes integer not null check (cooldown_minutes > 0),
  required_need text references public.need_types (key),
  required_min numeric check (required_min between 0 and 100),
  check ((required_need is null) = (required_min is null))
);
alter table public.need_actions enable row level security;
comment on table public.need_actions is 'Actions de base. Un besoin trop bas peut en bloquer une.';

create table public.need_action_effects (
  action_key text not null references public.need_actions (key) on delete cascade,
  need_key text not null references public.need_types (key),
  delta numeric not null check (delta <> 0 and delta between -100 and 100),
  primary key (action_key, need_key)
);
alter table public.need_action_effects enable row level security;

-- Gratuites pour l'instant : la nourriture et les soins coûteront de l'argent avec la boutique.
insert into public.need_actions (key, sort_order, cooldown_minutes, required_need, required_min) values
  ('nap', 1, 60, null, null),
  ('snack', 2, 60, null, null),
  ('wash', 3, 120, null, null),
  ('walk', 4, 60, 'energy', 20);
insert into public.need_action_effects (action_key, need_key, delta) values
  ('nap', 'energy', 35),
  ('snack', 'satiety', 30),
  ('wash', 'hygiene', 50),
  ('walk', 'morale', 15),
  ('walk', 'energy', -10);

-- 2. État des personnages ----------------------------------------------------------
create table public.character_needs (
  character_id uuid not null references public.characters (id) on delete cascade,
  need_key text not null references public.need_types (key),
  value numeric not null check (value between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (character_id, need_key)
);
alter table public.character_needs enable row level security;
comment on column public.character_needs.value is 'Valeur à updated_at. La valeur actuelle se calcule avec need_value().';

create table public.action_cooldowns (
  character_id uuid not null references public.characters (id) on delete cascade,
  action_key text not null references public.need_actions (key) on delete cascade,
  available_at timestamptz not null,
  primary key (character_id, action_key)
);
alter table public.action_cooldowns enable row level security;

create function public.need_value(p_value numeric, p_updated_at timestamptz, p_decay numeric)
returns numeric
language sql
stable
set search_path = ''
as $$
  select greatest(0, p_value - p_decay * greatest(0, extract(epoch from (now() - p_updated_at))) / 3600)
$$;

create function private.give_initial_needs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.character_needs (character_id, need_key, value)
  select new.id, n.key, n.initial_value from public.need_types n;
  return new;
end;
$$;

create trigger after_character_insert
  after insert on public.characters
  for each row execute function private.give_initial_needs();

-- Personnages créés avant cette migration.
insert into public.character_needs (character_id, need_key, value)
select c.id, n.key, n.initial_value from public.characters c cross join public.need_types n;

-- 3. Lecture -----------------------------------------------------------------------
-- Renvoie null si le personnage n'est pas au joueur connecté (RLS).
create function public.character_state(p_character_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with needs as (
    select t.key, t.sort_order, t.low_below,
           public.need_value(n.value, n.updated_at, t.decay_per_hour) as value
    from public.character_needs n
    join public.need_types t on t.key = n.need_key
    where n.character_id = p_character_id
  )
  select case when not exists (select 1 from needs) then null else jsonb_build_object(
    'needs', (
      select jsonb_agg(jsonb_build_object(
        'key', key, 'value', round(value)::integer, 'low', value < low_below) order by sort_order)
      from needs),
    'actions', (
      select jsonb_agg(jsonb_build_object(
        'key', a.key,
        'effects', (select jsonb_object_agg(e.need_key, e.delta)
                    from public.need_action_effects e where e.action_key = a.key),
        'available_at', case when c.available_at > now() then c.available_at end,
        'blocked_by', (select needs.key from needs
                       where needs.key = a.required_need and needs.value < a.required_min)
      ) order by a.sort_order)
      from public.need_actions a
      left join public.action_cooldowns c
        on c.action_key = a.key and c.character_id = p_character_id)
  ) end
$$;

-- 4. Action ----------------------------------------------------------------------
create function public.perform_action(p_character_id uuid, p_action_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action public.need_actions;
begin
  -- Le verrou empêche de jouer deux fois la même action en parallèle.
  perform 1 from public.characters c
  where c.id = p_character_id and c.account_id = auth.uid() and c.status = 'active'
  for update;
  if not found then
    raise exception 'character_not_found';
  end if;

  select * into v_action from public.need_actions a where a.key = p_action_key;
  if not found then
    raise exception 'unknown_action';
  end if;

  if exists (select 1 from public.action_cooldowns c
             where c.character_id = p_character_id and c.action_key = p_action_key
               and c.available_at > now()) then
    raise exception 'action_cooling_down';
  end if;

  if exists (select 1 from public.character_needs n
             join public.need_types t on t.key = n.need_key
             where n.character_id = p_character_id and n.need_key = v_action.required_need
               and public.need_value(n.value, n.updated_at, t.decay_per_hour)
                   < v_action.required_min) then
    raise exception 'need_too_low';
  end if;

  -- Refus si rien ne peut monter : le délai ne serait que perdu.
  if not exists (select 1 from public.need_action_effects e
                 join public.character_needs n
                   on n.character_id = p_character_id and n.need_key = e.need_key
                 join public.need_types t on t.key = n.need_key
                 where e.action_key = p_action_key and e.delta > 0
                   and public.need_value(n.value, n.updated_at, t.decay_per_hour) < 99) then
    raise exception 'nothing_to_gain';
  end if;

  update public.character_needs n
  set value = least(100, greatest(0,
        public.need_value(n.value, n.updated_at, t.decay_per_hour) + e.delta)),
      updated_at = now()
  from public.need_action_effects e, public.need_types t
  where n.character_id = p_character_id and e.action_key = p_action_key
    and e.need_key = n.need_key and t.key = n.need_key;

  insert into public.action_cooldowns (character_id, action_key, available_at)
  values (p_character_id, p_action_key, now() + make_interval(mins => v_action.cooldown_minutes))
  on conflict (character_id, action_key) do update set available_at = excluded.available_at;
end;
$$;

-- 5. Droits et politiques ----------------------------------------------------------
revoke all on public.need_types, public.need_actions, public.need_action_effects,
  public.character_needs, public.action_cooldowns from anon, authenticated;
revoke execute on function private.give_initial_needs() from public, anon, authenticated;
revoke execute on function public.need_value(numeric, timestamptz, numeric),
  public.character_state(uuid), public.perform_action(uuid, text)
  from public, anon, authenticated;

grant select on public.need_types, public.need_actions, public.need_action_effects,
  public.character_needs, public.action_cooldowns to authenticated;
grant execute on function public.need_value(numeric, timestamptz, numeric),
  public.character_state(uuid), public.perform_action(uuid, text) to authenticated;

create policy "Lire les besoins du jeu" on public.need_types
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les actions" on public.need_actions
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les effets" on public.need_action_effects
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));

create policy "Lire les besoins de ses personnages" on public.character_needs
  for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = character_id and c.account_id = (select auth.uid())));
create policy "Lire les délais de ses personnages" on public.action_cooldowns
  for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = character_id and c.account_id = (select auth.uid())));
