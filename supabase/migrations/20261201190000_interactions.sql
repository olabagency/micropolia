-- P1 — Gestes amicaux entre citoyens : coucou, câlin, bisou, tope-là, applaudissements.
-- Le catalogue est une donnée : on ajoute un geste par une ligne. Aucun texte libre.
-- Garde-fous : le destinataire peut les refuser (réglage), un blocage ou un masquage les
-- empêche, chaque geste a un délai d'attente par destinataire, et un plafond quotidien limite
-- l'envoi. Les deux joueurs gardent une trace dans leur journal de bord.
-- Seuls des gestes amicaux existent pour l'instant ; les gestes hostiles viendront avec leurs
-- règles propres (consentement renforcé, zones refuges) en P4.

-- 1. Données -------------------------------------------------------------------------------
create table public.interaction_types (
  key text primary key,
  sort_order integer not null,
  cooldown_minutes integer not null check (cooldown_minutes > 0)
);
alter table public.interaction_types enable row level security;
comment on column public.interaction_types.cooldown_minutes is 'Délai avant de refaire le même geste au même citoyen.';
insert into public.interaction_types (key, sort_order, cooldown_minutes) values
  ('wave', 1, 15), ('hug', 2, 60), ('kiss', 3, 60), ('high_five', 4, 30), ('cheer', 5, 30);

create table public.interactions (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.characters (id) on delete cascade,
  receiver_id uuid not null references public.characters (id) on delete cascade,
  type text not null references public.interaction_types (key),
  created_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);
alter table public.interactions enable row level security;
create index interactions_pair_idx on public.interactions (sender_id, receiver_id, type, created_at desc);
create index interactions_receiver_idx on public.interactions (receiver_id, type);
create index interactions_type_idx on public.interactions (type);

alter table public.character_profiles add column interactions_open boolean not null default true;
comment on column public.character_profiles.interactions_open is 'Faux : le joueur ne reçoit aucun geste. Absence de ligne : ouvert.';

-- 2. Journal de bord ----------------------------------------------------------------------------
insert into public.journal_event_types (key, category, sort_order) values
  ('interaction_received', 'social', 16), ('interaction_sent', 'social', 17);

create function private.journal_interaction()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.receiver_id, 'interaction_received',
    jsonb_build_object('interaction', new.type), new.sender_id, new.created_at);
  perform private.add_journal(new.sender_id, 'interaction_sent',
    jsonb_build_object('interaction', new.type), new.receiver_id, new.created_at);
  return new;
end;
$$;
create trigger interactions_journal after insert on public.interactions
  for each row execute function private.journal_interaction();

-- 3. Règles ----------------------------------------------------------------------------------------
create function private.interactions_open(p_character_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select p.interactions_open from public.character_profiles p
                   where p.character_id = p_character_id), true)
$$;

-- Fait un geste. Renvoie la date à partir de laquelle le même geste sera de nouveau possible.
create function public.send_interaction(p_sender_id uuid, p_receiver_id uuid, p_type text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cooldown integer;
  v_last timestamptz;
begin
  -- Le verrou sur l'expéditeur sérialise ses envois : délai et plafond restent fiables.
  perform private.lock_own_character(p_sender_id);
  select t.cooldown_minutes into v_cooldown from public.interaction_types t where t.key = p_type;
  if v_cooldown is null then
    raise exception 'unknown_type';
  end if;
  if not exists (select 1 from public.characters c
                 where c.id = p_receiver_id and c.kind = 'player' and c.status = 'active'
                   and c.account_id is distinct from auth.uid())
     or not private.can_interact(p_sender_id, p_receiver_id) then
    raise exception 'player_not_found';
  end if;
  if not private.interactions_open(p_receiver_id) then
    raise exception 'interactions_closed';
  end if;
  select max(i.created_at) into v_last from public.interactions i
  where i.sender_id = p_sender_id and i.receiver_id = p_receiver_id and i.type = p_type;
  if v_last is not null and v_last + make_interval(mins => v_cooldown) > now() then
    raise exception 'cooldown';
  end if;
  if (select count(*) from public.interactions i
      where i.sender_id = p_sender_id and i.created_at > now() - interval '24 hours') >= 40 then
    raise exception 'too_many_interactions';
  end if;
  insert into public.interactions (sender_id, receiver_id, type)
  values (p_sender_id, p_receiver_id, p_type);
  return now() + make_interval(mins => v_cooldown);
end;
$$;

-- Pour chaque geste : combien de fois le citoyen l'a reçu (public), quand je pourrai le
-- refaire, et s'il accepte les gestes.
create function public.interaction_state(p_character_id uuid, p_other_id uuid)
returns table (type text, total bigint, available_at timestamptz, open boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select t.key,
         (select count(*) from public.interactions i
          where i.receiver_id = p_other_id and i.type = t.key),
         (select max(i.created_at) + make_interval(mins => t.cooldown_minutes)
          from public.interactions i
          where i.sender_id = p_character_id and i.receiver_id = p_other_id and i.type = t.key
          having max(i.created_at) + make_interval(mins => t.cooldown_minutes) > now()),
         private.interactions_open(p_other_id)
  from public.interaction_types t
  where exists (select 1 from public.characters me
                where me.id = p_character_id and me.account_id = (select auth.uid()))
    and p_other_id is distinct from p_character_id
    and private.can_view(p_other_id)
  order by t.sort_order
$$;

-- Réglage du joueur : accepte-t-il les gestes ?
create function public.my_interactions_open(p_character_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.interactions_open(c.id) from public.characters c
  where c.id = p_character_id and c.account_id = (select auth.uid())
$$;

create function public.set_interactions_open(p_character_id uuid, p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_profiles (character_id, interactions_open)
  values (p_character_id, coalesce(p_open, true))
  on conflict (character_id) do update
    set interactions_open = coalesce(p_open, true), updated_at = now();
end;
$$;

-- 4. Droits ---------------------------------------------------------------------------------------------
revoke all on public.interaction_types, public.interactions from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.send_interaction(uuid, uuid, text),
  public.interaction_state(uuid, uuid), public.my_interactions_open(uuid),
  public.set_interactions_open(uuid, boolean) from public, anon, authenticated;
grant execute on function public.send_interaction(uuid, uuid, text),
  public.interaction_state(uuid, uuid), public.my_interactions_open(uuid),
  public.set_interactions_open(uuid, boolean) to authenticated;
