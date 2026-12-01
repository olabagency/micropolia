-- P1 — Objectifs d'onboarding et niveaux de citoyenneté.
-- Les objectifs et les niveaux sont des données. Ils se valident tout seuls, d'après ce que
-- le joueur a fait (métier, argent, logement…), sans écriture venue du client. Un objectif
-- validé le reste, avec sa date : le journal de bord s'en servira. Les points ne donnent
-- aucun argent : l'équilibre de l'économie n'est pas réglé.

-- 1. Données -------------------------------------------------------------------------------
create table public.objectives (
  key text primary key,
  sort_order integer not null,
  points integer not null default 1 check (points > 0)
);
alter table public.objectives enable row level security;
comment on table public.objectives is 'Objectifs d''onboarding. La condition de chacun est dans private.objective_done.';
insert into public.objectives (key, sort_order, points) values
  ('job', 1, 1), ('earn', 2, 1), ('housing', 3, 1), ('shop', 4, 1),
  ('sale', 5, 1), ('profile', 6, 1), ('comment', 7, 1);

create table public.citizenship_levels (
  key text primary key,
  level integer not null unique check (level >= 1),
  min_points integer not null unique check (min_points >= 0)
);
alter table public.citizenship_levels enable row level security;
insert into public.citizenship_levels (key, level, min_points) values
  ('newcomer', 1, 0), ('resident', 2, 2), ('citizen', 3, 4), ('notable', 4, 7);

create table public.character_objectives (
  character_id uuid not null references public.characters (id) on delete cascade,
  objective_key text not null references public.objectives (key),
  completed_at timestamptz not null default now(),
  primary key (character_id, objective_key)
);
alter table public.character_objectives enable row level security;
create index character_objectives_key_idx on public.character_objectives (objective_key);

-- 2. Règles --------------------------------------------------------------------------------------
create function private.objective_done(p_character_id uuid, p_key text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case p_key
    when 'job' then exists (select 1 from public.character_work w
                            where w.character_id = p_character_id)
    when 'earn' then exists (
      select 1 from public.ledger_entries e
      join public.ledger_accounts a on a.id = e.account_id
      join public.ledger_transactions t on t.id = e.transaction_id
      where a.party_id = p_character_id and e.amount_cents > 0
        and t.kind in ('salary', 'service'))
    when 'housing' then exists (select 1 from public.leases l
                                where l.character_id = p_character_id)
    when 'shop' then exists (
      select 1 from public.ledger_entries e
      join public.ledger_accounts a on a.id = e.account_id
      join public.ledger_transactions t on t.id = e.transaction_id
      where a.party_id = p_character_id and e.amount_cents < 0 and t.kind = 'purchase')
    when 'sale' then exists (select 1 from public.service_sales s
                             where s.provider_id = p_character_id)
    when 'profile' then exists (select 1 from public.character_profiles p
                                where p.character_id = p_character_id
                                  and p.published_at is not null)
    when 'comment' then exists (select 1 from public.profile_comments k
                                where k.author_id = p_character_id)
    else false
  end
$$;

-- Enregistre les objectifs nouvellement atteints.
create function private.sync_objectives(p_character_id uuid)
returns void
language sql
set search_path = ''
as $$
  insert into public.character_objectives (character_id, objective_key)
  select p_character_id, o.key from public.objectives o
  where private.objective_done(p_character_id, o.key)
  on conflict do nothing
$$;

create function private.citizenship_points(p_character_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(o.points), 0)::integer
  from public.character_objectives d
  join public.objectives o on o.key = d.objective_key
  where d.character_id = p_character_id
$$;

create function private.level_key(p_points integer)
returns text
language sql
stable
set search_path = ''
as $$
  select l.key from public.citizenship_levels l
  where l.min_points <= p_points order by l.level desc limit 1
$$;

-- 3. Lecture ---------------------------------------------------------------------------------------
create function public.citizenship_state(p_character_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points integer;
  v_level public.citizenship_levels;
  v_next public.citizenship_levels;
begin
  perform private.lock_own_character(p_character_id);
  perform private.sync_objectives(p_character_id);
  v_points := private.citizenship_points(p_character_id);
  select * into v_level from public.citizenship_levels l
  where l.min_points <= v_points order by l.level desc limit 1;
  select * into v_next from public.citizenship_levels l
  where l.level > v_level.level order by l.level limit 1;
  return jsonb_build_object(
    'points', v_points,
    'total_points', (select sum(o.points) from public.objectives o),
    'level', v_level.level,
    'level_key', v_level.key,
    'next_level_key', v_next.key,
    'next_min_points', v_next.min_points,
    'objectives', (select jsonb_agg(jsonb_build_object(
                     'key', o.key, 'points', o.points,
                     'completed_at', d.completed_at) order by o.sort_order)
                   from public.objectives o
                   left join public.character_objectives d
                     on d.objective_key = o.key and d.character_id = p_character_id));
end;
$$;

-- 4. La présence tient les objectifs à jour -----------------------------------------------------------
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
end;
$$;

-- 5. La Place publique montre le rang --------------------------------------------------------------------
drop function public.online_players();
create function public.online_players()
returns table (
  character_id uuid,
  first_name text,
  last_name text,
  sex text,
  age integer,
  job_key text,
  rank_key text,
  seen_at timestamptz,
  is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar ->> 'body',
         floor(public.game_year(now()) - c.birth_game_year)::integer,
         w.job_key, private.level_key(private.citizenship_points(c.id)),
         p.seen_at, c.account_id = auth.uid()
  from public.character_presence p
  join public.characters c on c.id = p.character_id
  left join public.character_work w on w.character_id = c.id
  where p.seen_at > now() - interval '1 hour'
    and c.kind = 'player' and private.can_view(c.id)
    and private.my_character_id() is not null
  order by c.first_name, c.last_name, c.id
  limit 100
$$;

-- 6. Droits ------------------------------------------------------------------------------------------------
revoke all on public.objectives, public.citizenship_levels, public.character_objectives
  from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.citizenship_state(uuid), public.touch_presence(uuid),
  public.online_players() from public, anon, authenticated;
grant execute on function public.citizenship_state(uuid), public.touch_presence(uuid),
  public.online_players() to authenticated;
