-- P1 — Journal de bord : l'histoire privée d'un personnage.
-- Le serveur écrit les entrées (déclencheurs sur les actes du joueur), jamais le client.
-- Une entrée ne garde que des faits (type + données) : le texte est composé à l'affichage.
-- Seul le propriétaire lit son journal. Il peut y ajouter des notes personnelles, privées
-- elles aussi. Les noms des autres joueurs ne sont montrés que si le joueur peut encore les
-- voir (ni blocage ni masquage). Ce journal alimentera les souvenirs narratifs de la P3.

-- 1. Catalogue des événements -----------------------------------------------------------------
create table public.journal_event_types (
  key text primary key,
  category text not null check (category in ('life', 'money', 'social', 'notes')),
  sort_order integer not null
);
alter table public.journal_event_types enable row level security;
insert into public.journal_event_types (key, category, sort_order) values
  ('born', 'life', 1), ('job_taken', 'life', 2), ('moved_in', 'life', 3),
  ('moved_out', 'life', 4), ('objective', 'life', 5), ('level_up', 'life', 6),
  ('salary', 'money', 7), ('purchase', 'money', 8), ('rent', 'money', 9),
  ('service_sold', 'social', 10), ('service_bought', 'social', 11),
  ('profile_published', 'social', 12), ('comment_received', 'social', 13),
  ('comment_approved', 'social', 14), ('note', 'notes', 15);

create table public.journal_entries (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters (id) on delete cascade,
  type text not null references public.journal_event_types (key),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  other_id uuid references public.characters (id) on delete set null,
  occurred_at timestamptz not null default now()
);
alter table public.journal_entries enable row level security;
create index journal_entries_character_idx on public.journal_entries (character_id, id desc);
create index journal_entries_type_idx on public.journal_entries (type);
create index journal_entries_other_idx on public.journal_entries (other_id);
comment on table public.journal_entries is 'Journal privé du personnage. Écrit par des déclencheurs et par add_journal_note.';

-- 2. Écriture ------------------------------------------------------------------------------------
create function private.add_journal(
  p_character_id uuid, p_type text, p_data jsonb default '{}'::jsonb,
  p_other_id uuid default null, p_at timestamptz default now()
)
returns void
language sql
set search_path = ''
as $$
  insert into public.journal_entries (character_id, type, data, other_id, occurred_at)
  select c.id, p_type, p_data, p_other_id, p_at
  from public.characters c
  where c.id = p_character_id and c.kind = 'player'
$$;

create function private.journal_born()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.id, 'born', '{}'::jsonb, null, new.created_at);
  return new;
end;
$$;
create trigger characters_journal after insert on public.characters
  for each row execute function private.journal_born();

create function private.journal_job()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.character_id, 'job_taken',
                              jsonb_build_object('job', new.job_key), null, new.changed_at);
  return new;
end;
$$;
create trigger character_work_journal_insert after insert on public.character_work
  for each row execute function private.journal_job();
create trigger character_work_journal_update after update of job_key on public.character_work
  for each row when (old.job_key is distinct from new.job_key)
  execute function private.journal_job();

create function private.journal_move_in()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.character_id, 'moved_in',
                              jsonb_build_object('housing', new.housing_key));
  return new;
end;
$$;
create trigger leases_journal_insert after insert on public.leases
  for each row execute function private.journal_move_in();
create trigger leases_journal_update after update of housing_key on public.leases
  for each row when (old.housing_key is distinct from new.housing_key)
  execute function private.journal_move_in();

create function private.journal_move_out()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(old.character_id, 'moved_out',
                              jsonb_build_object('housing', old.housing_key));
  return old;
end;
$$;
create trigger leases_journal_delete after delete on public.leases
  for each row execute function private.journal_move_out();

-- Salaires, achats et loyers. Les services passent par service_sales, pour ne pas doubler.
create function private.journal_ledger()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_party uuid;
  v_kind text;
begin
  select a.party_id into v_party from public.ledger_accounts a where a.id = new.account_id;
  if v_party is null then
    return new;
  end if;
  select t.kind into v_kind from public.ledger_transactions t where t.id = new.transaction_id;
  if v_kind = 'salary' and new.amount_cents > 0 then
    perform private.add_journal(v_party, 'salary', jsonb_build_object('amount', new.amount_cents));
  elsif v_kind in ('purchase', 'rent') and new.amount_cents < 0 then
    perform private.add_journal(v_party, v_kind, jsonb_build_object('amount', -new.amount_cents));
  end if;
  return new;
end;
$$;
create trigger ledger_entries_journal after insert on public.ledger_entries
  for each row execute function private.journal_ledger();

create function private.journal_sale()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.provider_id, 'service_sold',
    jsonb_build_object('job', new.job_key, 'amount', new.price_cents), new.buyer_id, new.sold_at);
  perform private.add_journal(new.buyer_id, 'service_bought',
    jsonb_build_object('job', new.job_key, 'amount', new.price_cents), new.provider_id, new.sold_at);
  return new;
end;
$$;
create trigger service_sales_journal after insert on public.service_sales
  for each row execute function private.journal_sale();

-- Objectif accompli, et passage de rang s'il y en a un. Plusieurs objectifs peuvent être
-- enregistrés par la même requête : le rang « avant » ne compte que les objectifs placés
-- avant celui-ci (date, puis clé), pour qu'un seul passage de rang soit noté.
create function private.journal_objective()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_before integer;
  v_after integer;
begin
  select coalesce(sum(o.points), 0)::integer into v_before
  from public.character_objectives d
  join public.objectives o on o.key = d.objective_key
  where d.character_id = new.character_id
    and (d.completed_at, d.objective_key) < (new.completed_at, new.objective_key);
  v_after := v_before + (select o.points from public.objectives o where o.key = new.objective_key);
  perform private.add_journal(new.character_id, 'objective',
                              jsonb_build_object('objective', new.objective_key), null,
                              new.completed_at);
  if private.level_key(v_after) is distinct from private.level_key(v_before) then
    perform private.add_journal(new.character_id, 'level_up',
                                jsonb_build_object('level', private.level_key(v_after)), null,
                                new.completed_at);
  end if;
  return new;
end;
$$;
create trigger character_objectives_journal after insert on public.character_objectives
  for each row execute function private.journal_objective();

create function private.journal_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.character_id, 'profile_published', '{}'::jsonb, null,
                              new.published_at);
  return new;
end;
$$;
create trigger character_profiles_journal after update of published_at on public.character_profiles
  for each row when (old.published_at is null and new.published_at is not null)
  execute function private.journal_profile();

create function private.journal_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.add_journal(new.profile_id, 'comment_received', '{}'::jsonb, new.author_id,
                                new.created_at);
  elsif new.status = 'approved' and old.status is distinct from 'approved' then
    perform private.add_journal(new.author_id, 'comment_approved', '{}'::jsonb, new.profile_id);
  end if;
  return new;
end;
$$;
create trigger profile_comments_journal_insert after insert on public.profile_comments
  for each row execute function private.journal_comment();
create trigger profile_comments_journal_update after update of status on public.profile_comments
  for each row execute function private.journal_comment();

-- 3. Reprise de l'historique existant (une seule fois, dans l'ordre du temps) ----------------------
-- Les baux n'ont pas de date : ils ne sont pas repris. Les services passent par service_sales.
insert into public.journal_entries (character_id, type, data, other_id, occurred_at)
select character_id, type, data, other_id, occurred_at from (
  select c.id as character_id, 'born' as type, '{}'::jsonb as data, null::uuid as other_id,
         c.created_at as occurred_at
  from public.characters c where c.kind = 'player'
  union all
  select w.character_id, 'job_taken', jsonb_build_object('job', w.job_key), null, w.changed_at
  from public.character_work w join public.characters c on c.id = w.character_id and c.kind = 'player'
  union all
  select d.character_id, 'objective', jsonb_build_object('objective', d.objective_key), null,
         d.completed_at
  from public.character_objectives d
  union all
  select a.party_id, t.kind, jsonb_build_object('amount', abs(e.amount_cents)), null, t.created_at
  from public.ledger_entries e
  join public.ledger_accounts a on a.id = e.account_id and a.party_id is not null
  join public.ledger_transactions t on t.id = e.transaction_id
  join public.characters c on c.id = a.party_id and c.kind = 'player'
  where (t.kind = 'salary' and e.amount_cents > 0)
     or (t.kind in ('purchase', 'rent') and e.amount_cents < 0)
  union all
  select s.provider_id, 'service_sold',
         jsonb_build_object('job', s.job_key, 'amount', s.price_cents), s.buyer_id, s.sold_at
  from public.service_sales s
  union all
  select s.buyer_id, 'service_bought',
         jsonb_build_object('job', s.job_key, 'amount', s.price_cents), s.provider_id, s.sold_at
  from public.service_sales s
  union all
  select p.character_id, 'profile_published', '{}'::jsonb, null, p.published_at
  from public.character_profiles p where p.published_at is not null
) history
order by occurred_at, character_id;

-- 4. Lecture et notes ---------------------------------------------------------------------------------
-- Les entrées d'un joueur, les plus récentes d'abord. p_before : id de la dernière lue.
create function public.my_journal(
  p_character_id uuid, p_before bigint default null, p_limit integer default 30,
  p_category text default null
)
returns table (
  id bigint,
  type text,
  category text,
  data jsonb,
  other_id uuid,
  other_name text,
  occurred_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select j.id, j.type, t.category, j.data, j.other_id,
         case when j.other_id is not null and private.can_view(j.other_id)
              then o.first_name || ' ' || o.last_name end,
         j.occurred_at
  from public.journal_entries j
  join public.journal_event_types t on t.key = j.type
  join public.characters c on c.id = j.character_id
  left join public.characters o on o.id = j.other_id
  where j.character_id = p_character_id and c.account_id = (select auth.uid())
    and (p_before is null or j.id < p_before)
    and (p_category is null or t.category = p_category)
  order by j.id desc
  limit least(greatest(coalesce(p_limit, 30), 1), 50)
$$;

create function public.journal_summary(p_character_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total', count(*),
    'life', count(*) filter (where t.category = 'life'),
    'money', count(*) filter (where t.category = 'money'),
    'social', count(*) filter (where t.category = 'social'),
    'notes', count(*) filter (where t.category = 'notes'),
    'first_at', min(j.occurred_at))
  from public.journal_entries j
  join public.journal_event_types t on t.key = j.type
  join public.characters c on c.id = j.character_id
  where j.character_id = p_character_id and c.account_id = (select auth.uid())
$$;

-- Texte privé : longueur et caractères de contrôle seulement (personne d'autre ne le lit).
create function private.clean_note(p_text text, p_max integer)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_text text := btrim(regexp_replace(
    replace(normalize(coalesce(p_text, ''), nfc), E'\r', ''), E'\n{3,}', E'\n\n', 'g'));
begin
  if char_length(v_text) > p_max then
    raise exception 'text_too_long';
  end if;
  if regexp_replace(v_text, E'\n', '', 'g') ~ '[[:cntrl:]]' then
    raise exception 'text_not_allowed';
  end if;
  return v_text;
end;
$$;

create function public.add_journal_note(p_character_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text;
begin
  perform private.lock_own_character(p_character_id);
  v_body := private.clean_note(p_body, 500);
  if v_body = '' then
    raise exception 'text_empty';
  end if;
  if (select count(*) from public.journal_entries j
      where j.character_id = p_character_id and j.type = 'note'
        and j.occurred_at > now() - interval '24 hours') >= 20 then
    raise exception 'too_many_notes';
  end if;
  perform private.add_journal(p_character_id, 'note', jsonb_build_object('body', v_body));
end;
$$;

-- Seules les notes se suppriment : le reste du journal est un fait.
create function public.delete_journal_note(p_character_id uuid, p_entry_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  delete from public.journal_entries
  where id = p_entry_id and character_id = p_character_id and type = 'note';
  if not found then
    raise exception 'entry_not_found';
  end if;
end;
$$;

-- 5. Droits ----------------------------------------------------------------------------------------------
revoke all on public.journal_event_types, public.journal_entries from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.my_journal(uuid, bigint, integer, text),
  public.journal_summary(uuid), public.add_journal_note(uuid, text),
  public.delete_journal_note(uuid, bigint) from public, anon, authenticated;
grant execute on function public.my_journal(uuid, bigint, integer, text),
  public.journal_summary(uuid), public.add_journal_note(uuid, text),
  public.delete_journal_note(uuid, bigint) to authenticated;
