-- P1 — Modération de base : filtre des noms, blocage, signalement et file de modération.
-- Aucun texte libre n'est saisi par les joueurs.

-- 1. Filtre des noms (mots entiers, sans accents). Liste de départ, à compléter.
insert into private.reserved_name_terms (term) values
  ('connard'), ('connasse'), ('conne'), ('salope'), ('salaud'), ('pute'), ('putain'),
  ('encule'), ('enculee'), ('batard'), ('batarde'), ('merde'), ('bite'), ('couille'),
  ('couilles'), ('chatte'), ('nique'), ('niquer'), ('petasse'), ('pouffiasse'),
  ('nazi'), ('hitler'), ('fuck'), ('fucker'), ('shit'), ('bitch'), ('cunt'), ('whore'),
  ('porn'), ('porno')
on conflict (term) do nothing;

-- 2. Tables ------------------------------------------------------------------------
create table public.player_blocks (
  blocker_id uuid not null references public.accounts (id) on delete cascade,
  blocked_id uuid not null references public.accounts (id) on delete cascade,
  -- Personnage désigné au moment du blocage : le seul nom montré au joueur.
  blocked_character_id uuid not null references public.characters (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.player_blocks enable row level security;
create index player_blocks_blocked_idx on public.player_blocks (blocked_id);
create index player_blocks_character_idx on public.player_blocks (blocked_character_id);

create table public.content_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references public.accounts (id) on delete set null,
  target_character_id uuid not null references public.characters (id) on delete cascade,
  reason text not null check (reason in ('name', 'behaviour', 'underage', 'other')),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.content_reports enable row level security;
create unique index content_reports_open_idx
  on public.content_reports (reporter_id, target_character_id) where status = 'open';
create index content_reports_target_idx on public.content_reports (target_character_id);

create table public.hidden_characters (
  character_id uuid primary key references public.characters (id) on delete cascade,
  hidden_at timestamptz not null default now()
);
alter table public.hidden_characters enable row level security;
comment on table public.hidden_characters is 'Personnages masqués par la modération : invisibles des autres joueurs.';

create table private.moderation_actions (
  id bigint generated always as identity primary key,
  moderator_id uuid references public.accounts (id) on delete set null,
  target_character_id uuid not null,
  action text not null check (action in ('hide', 'restore', 'dismiss')),
  created_at timestamptz not null default now()
);
alter table private.moderation_actions enable row level security;
comment on table private.moderation_actions is 'Journal des décisions, en ajout seul.';

-- 3. Règles communes -----------------------------------------------------------------
create function private.is_moderator()
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.account_roles r
                 where r.account_id = auth.uid() and r.role in ('moderator', 'admin'))
$$;

-- Vrai si les deux personnages peuvent se voir et commercer.
create function private.can_interact(p_first uuid, p_second uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (select 1 from public.hidden_characters h
                     where h.character_id in (p_first, p_second))
     and not exists (
       select 1 from public.player_blocks b
       join public.characters x on x.account_id = b.blocker_id
       join public.characters y on y.account_id = b.blocked_id
       where (x.id = p_first and y.id = p_second) or (x.id = p_second and y.id = p_first))
$$;

create function private.check_request_allowed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('pending', 'accepted')
     and not private.can_interact(new.buyer_id, new.provider_id) then
    raise exception 'service_unavailable';
  end if;
  return new;
end;
$$;
create trigger service_requests_allowed
  before insert or update of status on public.service_requests
  for each row execute function private.check_request_allowed();

create or replace function public.available_services(p_buyer_id uuid)
returns table (
  provider_id uuid,
  first_name text,
  last_name text,
  avatar jsonb,
  job_key text,
  price_cents bigint,
  effects jsonb,
  next_purchase_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar, j.key, j.service_price_cents,
         (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
          where e.job_key = j.key and e.target = 'buyer'),
         (select max(s.sold_at) + make_interval(mins => j.buyer_cooldown_minutes)
          from public.service_sales s
          where s.buyer_id = p_buyer_id and s.job_key = j.key
            and s.sold_at > now() - make_interval(mins => j.buyer_cooldown_minutes))
  from public.character_work w
  join public.jobs j on j.key = w.job_key
  join public.characters c on c.id = w.character_id
  where w.available_until > now() and c.status = 'active'
    and c.account_id is distinct from auth.uid()
    and private.current_need(c.id, 'energy') >= j.min_energy
    and private.can_interact(p_buyer_id, c.id)
    and exists (select 1 from public.characters mine
                where mine.id = p_buyer_id and mine.account_id = auth.uid())
  order by j.sort_order, w.available_until desc, c.id
  limit 50
$$;

drop function public.incoming_requests(uuid);
create function public.incoming_requests(p_provider_id uuid)
returns table (id bigint, buyer_id uuid, buyer_name text, job_key text, price_cents bigint,
               expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, b.id, b.first_name || ' ' || b.last_name, r.job_key, r.price_cents, r.expires_at
  from public.service_requests r
  join public.characters p on p.id = r.provider_id and p.account_id = auth.uid()
  join public.character_work w on w.character_id = p.id and w.job_key = r.job_key
  join public.characters b on b.id = r.buyer_id and b.status = 'active'
  where r.provider_id = p_provider_id and r.status = 'pending' and r.expires_at > now()
  order by r.created_at, r.id
$$;
revoke execute on function public.incoming_requests(uuid) from public, anon, authenticated;
grant execute on function public.incoming_requests(uuid) to authenticated;

-- 4. Actions des joueurs ---------------------------------------------------------------
create function public.block_player(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_other uuid;
begin
  perform 1 from public.accounts a where a.id = v_me;
  if not found then
    raise exception 'account_required';
  end if;
  select c.account_id into v_other from public.characters c
  where c.id = p_character_id and c.account_id is distinct from v_me;
  if v_other is null then
    raise exception 'player_not_found';
  end if;
  insert into public.player_blocks (blocker_id, blocked_id, blocked_character_id)
  values (v_me, v_other, p_character_id)
  on conflict do nothing;
  -- Les demandes en attente entre les deux joueurs sont annulées.
  update public.service_requests r set status = 'cancelled', answered_at = now()
  from public.characters x, public.characters y
  where r.status = 'pending' and x.id = r.buyer_id and y.id = r.provider_id
    and ((x.account_id = v_me and y.account_id = v_other)
      or (x.account_id = v_other and y.account_id = v_me));
end;
$$;

create function public.unblock_player(p_character_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.player_blocks
  where blocker_id = auth.uid() and blocked_character_id = p_character_id
$$;

create function public.my_blocks()
returns table (character_id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name || ' ' || c.last_name
  from public.player_blocks b
  join public.characters c on c.id = b.blocked_character_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc
$$;

create function public.report_player(p_character_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  -- Le verrou rend la limite quotidienne fiable.
  perform 1 from public.accounts a where a.id = v_me for update;
  if not found then
    raise exception 'account_required';
  end if;
  if not exists (select 1 from public.characters c
                 where c.id = p_character_id and c.account_id is distinct from v_me
                   and c.status = 'active') then
    raise exception 'player_not_found';
  end if;
  if p_reason is null or p_reason not in ('name', 'behaviour', 'underage', 'other') then
    raise exception 'invalid_reason';
  end if;
  if (select count(*) from public.content_reports r
      where r.reporter_id = v_me and r.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'too_many_reports';
  end if;
  begin
    insert into public.content_reports (reporter_id, target_character_id, reason)
    values (v_me, p_character_id, p_reason);
  exception when unique_violation then
    raise exception 'already_reported';
  end;
end;
$$;

-- 5. Modérateurs -------------------------------------------------------------------------
-- Une ligne par personnage signalé ou masqué. Le signaleur n'est pas montré.
create function public.moderation_queue()
returns table (character_id uuid, name text, reports bigint, reasons text[], hidden boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderator_required';
  end if;
  return query
  select c.id, c.first_name || ' ' || c.last_name,
         count(r.id),
         coalesce(array_agg(distinct r.reason) filter (where r.id is not null), '{}'),
         h.character_id is not null
  from public.characters c
  left join public.content_reports r on r.target_character_id = c.id and r.status = 'open'
  left join public.hidden_characters h on h.character_id = c.id
  where r.id is not null or h.character_id is not null
  group by c.id, h.character_id
  order by bool_or(r.reason = 'underage') desc nulls last, count(r.id) desc, c.id
  limit 100;
end;
$$;

create function public.moderate_character(p_character_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderator_required';
  end if;
  if p_action is null or p_action not in ('hide', 'restore', 'dismiss') then
    raise exception 'invalid_action';
  end if;
  perform 1 from public.characters c where c.id = p_character_id for update;
  if not found then
    raise exception 'player_not_found';
  end if;
  if exists (select 1 from public.characters c
             where c.id = p_character_id and c.account_id = auth.uid()) then
    raise exception 'own_character';
  end if;
  if p_action = 'hide' then
    insert into public.hidden_characters (character_id) values (p_character_id)
    on conflict do nothing;
    update public.service_requests set status = 'cancelled', answered_at = now()
    where status = 'pending' and p_character_id in (buyer_id, provider_id);
  elsif p_action = 'restore' then
    delete from public.hidden_characters where character_id = p_character_id;
  end if;
  update public.content_reports set status = 'closed'
  where target_character_id = p_character_id and status = 'open';
  insert into private.moderation_actions (moderator_id, target_character_id, action)
  values (auth.uid(), p_character_id, p_action);
end;
$$;

-- 6. Droits ------------------------------------------------------------------------------
-- Aucune lecture directe : tout passe par les fonctions.
revoke all on public.player_blocks, public.content_reports, public.hidden_characters
  from anon, authenticated;
revoke all on private.moderation_actions from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.block_player(uuid), public.unblock_player(uuid),
  public.my_blocks(), public.report_player(uuid, text), public.moderation_queue(),
  public.moderate_character(uuid, text) from public, anon, authenticated;
grant execute on function public.block_player(uuid), public.unblock_player(uuid),
  public.my_blocks(), public.report_player(uuid, text), public.moderation_queue(),
  public.moderate_character(uuid, text) to authenticated;
