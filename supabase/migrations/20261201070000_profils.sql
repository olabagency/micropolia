-- P1 — Profil public et commentaires de profil.
-- Le profil a un brouillon (privé) et une version publiée (filtrée). Les données de jeu
-- (âge, métier) viennent du serveur. Un commentaire reste en attente jusqu'à la décision
-- du joueur qui possède le profil, sans jamais échapper aux règles de la cité.
-- Aucune lecture directe des tables : tout passe par les fonctions.

-- 1. Choix prédéfinis (pas de HTML libre, pas d'image importée) ------------------------
create table public.profile_banners (
  key text primary key,
  sort_order integer not null
);
alter table public.profile_banners enable row level security;
insert into public.profile_banners (key, sort_order) values
  ('dawn', 1), ('harbor', 2), ('garden', 3), ('neon', 4), ('dune', 5);

create table public.profile_moods (
  key text primary key,
  sort_order integer not null
);
alter table public.profile_moods enable row level security;
insert into public.profile_moods (key, sort_order) values
  ('calm', 1), ('happy', 2), ('busy', 3), ('dreamy', 4), ('proud', 5);

-- 2. Tables ------------------------------------------------------------------------------
create table public.character_profiles (
  character_id uuid primary key references public.characters (id) on delete cascade,
  draft_banner text not null default 'dawn' references public.profile_banners (key),
  draft_mood text references public.profile_moods (key),
  draft_bio text not null default '' check (char_length(draft_bio) <= 500),
  banner text references public.profile_banners (key),
  mood text references public.profile_moods (key),
  bio text check (char_length(bio) <= 500),
  published_at timestamptz,
  comments_open boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.character_profiles enable row level security;
create index character_profiles_banner_idx on public.character_profiles (banner);
create index character_profiles_draft_banner_idx on public.character_profiles (draft_banner);
create index character_profiles_mood_idx on public.character_profiles (mood);
create index character_profiles_draft_mood_idx on public.character_profiles (draft_mood);
comment on table public.character_profiles is 'Brouillon (draft_*) privé ; version publiée (sans préfixe) visible des autres, filtrée à la publication.';

create table public.profile_comments (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.characters (id) on delete cascade,
  author_id uuid not null references public.characters (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  check (profile_id <> author_id)
);
alter table public.profile_comments enable row level security;
create index profile_comments_profile_idx on public.profile_comments (profile_id, status, created_at);
create index profile_comments_author_idx on public.profile_comments (author_id, created_at);
comment on column public.profile_comments.hidden is 'Masqué par la modération : invisible de tous, y compris du propriétaire.';

create table public.comment_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references public.accounts (id) on delete set null,
  comment_id bigint not null references public.profile_comments (id) on delete cascade,
  reason text not null check (reason in ('behaviour', 'underage', 'other')),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.comment_reports enable row level security;
create unique index comment_reports_open_idx
  on public.comment_reports (reporter_id, comment_id) where status = 'open';
create index comment_reports_comment_idx on public.comment_reports (comment_id);

-- Le journal des décisions accepte aussi les commentaires.
alter table private.moderation_actions alter column target_character_id drop not null;
alter table private.moderation_actions add column comment_id bigint;
alter table private.moderation_actions add constraint moderation_actions_target_check
  check (target_character_id is not null or comment_id is not null);

-- Un profil peut être signalé comme tel.
alter table public.content_reports drop constraint content_reports_reason_check;
alter table public.content_reports add constraint content_reports_reason_check
  check (reason in ('name', 'behaviour', 'underage', 'profile', 'other'));

-- 3. Règles communes ---------------------------------------------------------------------
create function private.my_character_id()
returns uuid
language sql
stable
set search_path = ''
as $$
  select c.id from public.characters c
  where c.account_id = auth.uid() and c.status = 'active'
  order by c.created_at, c.id
  limit 1
$$;

-- Vrai si le joueur connecté peut voir ce personnage : le sien, ou un autre actif,
-- ni masqué par la modération ni lié à lui par un blocage.
create function private.can_view(p_character_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.characters t
    where t.id = p_character_id and t.status = 'active'
      and (t.account_id = auth.uid()
           or (private.my_character_id() is not null
               and private.can_interact(private.my_character_id(), t.id))))
$$;

-- Nettoie et filtre un texte saisi : longueur, caractères de contrôle, liens, mots interdits.
-- Les retours à la ligne simples et les paragraphes sont conservés.
create function private.clean_text(p_text text, p_max integer)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_text text := btrim(regexp_replace(
    replace(replace(normalize(coalesce(p_text, ''), nfc), E'\r', ''), '’', ''''),
    E'\n{3,}', E'\n\n', 'g'));
begin
  if char_length(v_text) > p_max then
    raise exception 'text_too_long';
  end if;
  if regexp_replace(v_text, E'\n', '', 'g') ~ '[[:cntrl:]]' then
    raise exception 'text_not_allowed';
  end if;
  if lower(v_text) ~ '(://|www\.|@[a-z0-9])' then
    raise exception 'text_not_allowed';
  end if;
  if exists (
    select 1 from private.reserved_name_terms r
    where r.term = any (regexp_split_to_array(private.name_key(v_text), '[^a-z0-9]+'))
  ) then
    raise exception 'text_not_allowed';
  end if;
  return v_text;
end;
$$;

-- 4. Profil : lecture --------------------------------------------------------------------
-- Brouillon et version publiée du joueur propriétaire. Crée la ligne au premier appel.
create function public.my_profile(p_character_id uuid)
returns table (
  draft_banner text,
  draft_mood text,
  draft_bio text,
  banner text,
  mood text,
  bio text,
  published_at timestamptz,
  comments_open boolean,
  pending_comments bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_profiles (character_id) values (p_character_id)
  on conflict do nothing;
  return query
  select p.draft_banner, p.draft_mood, p.draft_bio, p.banner, p.mood, p.bio, p.published_at,
         p.comments_open,
         (select count(*) from public.profile_comments k
          where k.profile_id = p.character_id and k.status = 'pending' and not k.hidden
            and private.can_interact(p.character_id, k.author_id))
  from public.character_profiles p
  where p.character_id = p_character_id;
end;
$$;

-- Profil tel que le voient les autres : seule la version publiée, plus les données de jeu.
create function public.public_profile(p_character_id uuid)
returns table (
  character_id uuid,
  first_name text,
  last_name text,
  avatar jsonb,
  age integer,
  job_key text,
  member_since timestamptz,
  banner text,
  mood text,
  bio text,
  published boolean,
  comments_open boolean,
  is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar,
         floor(public.game_year(now()) - c.birth_game_year)::integer,
         w.job_key, c.created_at,
         case when p.published_at is not null then p.banner end,
         case when p.published_at is not null then p.mood end,
         case when p.published_at is not null then p.bio end,
         p.published_at is not null,
         p.published_at is not null and p.comments_open,
         c.account_id = auth.uid()
  from public.characters c
  left join public.character_profiles p on p.character_id = c.id
  left join public.character_work w on w.character_id = c.id
  where c.id = p_character_id and private.can_view(c.id)
$$;

-- 5. Profil : écriture ---------------------------------------------------------------------
create function public.save_profile_draft(
  p_character_id uuid, p_banner text, p_mood text, p_bio text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bio text;
begin
  perform private.lock_own_character(p_character_id);
  if not exists (select 1 from public.profile_banners b where b.key = p_banner)
     or (p_mood is not null and not exists (select 1 from public.profile_moods m where m.key = p_mood))
  then
    raise exception 'invalid_choice';
  end if;
  v_bio := private.clean_text(p_bio, 500);
  insert into public.character_profiles (character_id, draft_banner, draft_mood, draft_bio)
  values (p_character_id, p_banner, p_mood, v_bio)
  on conflict (character_id) do update
    set draft_banner = excluded.draft_banner, draft_mood = excluded.draft_mood,
        draft_bio = excluded.draft_bio, updated_at = now();
end;
$$;

-- Le brouillon est filtré de nouveau : la liste des mots interdits a pu s'allonger.
create function public.publish_profile(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.character_profiles;
begin
  perform private.lock_own_character(p_character_id);
  select * into v_profile from public.character_profiles p
  where p.character_id = p_character_id for update;
  if not found then
    raise exception 'no_draft';
  end if;
  update public.character_profiles
  set banner = draft_banner, mood = draft_mood,
      bio = private.clean_text(draft_bio, 500),
      published_at = now(), updated_at = now()
  where character_id = p_character_id;
end;
$$;

create function public.set_comments_open(p_character_id uuid, p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_profiles (character_id, comments_open)
  values (p_character_id, coalesce(p_open, true))
  on conflict (character_id) do update
    set comments_open = coalesce(p_open, true), updated_at = now();
end;
$$;

-- 6. Commentaires ----------------------------------------------------------------------------
create function public.post_comment(p_author_id uuid, p_profile_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text;
begin
  perform private.lock_own_character(p_author_id);
  if p_profile_id = p_author_id then
    raise exception 'own_profile';
  end if;
  if not exists (select 1 from public.characters c
                 where c.id = p_profile_id and c.status = 'active'
                   and c.account_id is distinct from auth.uid())
     or not private.can_interact(p_author_id, p_profile_id) then
    raise exception 'player_not_found';
  end if;
  if not exists (select 1 from public.character_profiles p
                 where p.character_id = p_profile_id and p.published_at is not null
                   and p.comments_open) then
    raise exception 'comments_closed';
  end if;
  v_body := private.clean_text(p_body, 300);
  if v_body = '' then
    raise exception 'text_empty';
  end if;
  if (select count(*) from public.profile_comments k
      where k.author_id = p_author_id and k.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too_many_comments';
  end if;
  if (select count(*) from public.profile_comments k
      where k.author_id = p_author_id and k.profile_id = p_profile_id
        and k.status = 'pending') >= 3 then
    raise exception 'too_many_pending';
  end if;
  insert into public.profile_comments (profile_id, author_id, body)
  values (p_profile_id, p_author_id, v_body);
end;
$$;

-- Commentaires visibles : les approuvés pour tous, plus les en-attente pour le propriétaire
-- du profil et pour leur auteur.
create function public.profile_comments_for(p_profile_id uuid)
returns table (
  id bigint,
  author_id uuid,
  author_name text,
  body text,
  status text,
  mine boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select k.id, k.author_id, a.first_name || ' ' || a.last_name, k.body, k.status,
         a.account_id = auth.uid(), k.created_at
  from public.profile_comments k
  join public.characters a on a.id = k.author_id
  join public.characters o on o.id = k.profile_id
  where k.profile_id = p_profile_id and private.can_view(k.profile_id) and not k.hidden
    and k.status <> 'rejected'
    and (a.account_id = auth.uid() or private.can_interact(k.profile_id, k.author_id))
    and (k.status = 'approved' or a.account_id = auth.uid() or o.account_id = auth.uid())
    and (a.account_id = auth.uid() or o.account_id = auth.uid()
         or private.can_interact(private.my_character_id(), k.author_id))
  order by k.created_at desc, k.id desc
  limit 50
$$;

-- Le propriétaire du profil approuve, refuse ou supprime un commentaire.
create function public.decide_comment(p_character_id uuid, p_comment_id bigint, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  if p_action is null or p_action not in ('approve', 'reject', 'delete') then
    raise exception 'invalid_action';
  end if;
  perform 1 from public.profile_comments k
  where k.id = p_comment_id and k.profile_id = p_character_id for update;
  if not found then
    raise exception 'comment_not_found';
  end if;
  if p_action = 'delete' then
    delete from public.profile_comments where id = p_comment_id;
  else
    update public.profile_comments
    set status = case p_action when 'approve' then 'approved' else 'rejected' end,
        decided_at = now()
    where id = p_comment_id;
  end if;
end;
$$;

-- L'auteur supprime son propre commentaire.
create function public.delete_comment(p_author_id uuid, p_comment_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_author_id);
  delete from public.profile_comments where id = p_comment_id and author_id = p_author_id;
  if not found then
    raise exception 'comment_not_found';
  end if;
end;
$$;

create function public.report_comment(p_comment_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  perform 1 from public.accounts a where a.id = v_me for update;
  if not found then
    raise exception 'account_required';
  end if;
  if p_reason is null or p_reason not in ('behaviour', 'underage', 'other') then
    raise exception 'invalid_reason';
  end if;
  if not exists (
    select 1 from public.profile_comments k
    join public.characters a on a.id = k.author_id
    where k.id = p_comment_id and k.status = 'approved' and not k.hidden
      and a.account_id is distinct from v_me and private.can_view(k.profile_id)
  ) then
    raise exception 'comment_not_found';
  end if;
  if (select count(*) from public.comment_reports r
      where r.reporter_id = v_me and r.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'too_many_reports';
  end if;
  begin
    insert into public.comment_reports (reporter_id, comment_id, reason)
    values (v_me, p_comment_id, p_reason);
  exception when unique_violation then
    raise exception 'already_reported';
  end;
end;
$$;

-- Le signalement d'un profil passe par report_player, avec le motif « profile ».
create or replace function public.report_player(p_character_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  perform 1 from public.accounts a where a.id = v_me for update;
  if not found then
    raise exception 'account_required';
  end if;
  if not exists (select 1 from public.characters c
                 where c.id = p_character_id and c.account_id is distinct from v_me
                   and c.status = 'active') then
    raise exception 'player_not_found';
  end if;
  if p_reason is null or p_reason not in ('name', 'behaviour', 'underage', 'profile', 'other') then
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

-- 7. Modérateurs ----------------------------------------------------------------------------
-- Une ligne par commentaire signalé ou masqué. Le signaleur n'est pas montré.
create function public.comment_moderation_queue()
returns table (
  comment_id bigint, author_name text, profile_name text, body text,
  reports bigint, reasons text[], hidden boolean
)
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
  select k.id, a.first_name || ' ' || a.last_name, o.first_name || ' ' || o.last_name, k.body,
         count(r.id),
         coalesce(array_agg(distinct r.reason) filter (where r.id is not null), '{}'),
         k.hidden
  from public.profile_comments k
  join public.characters a on a.id = k.author_id
  join public.characters o on o.id = k.profile_id
  left join public.comment_reports r on r.comment_id = k.id and r.status = 'open'
  where r.id is not null or k.hidden
  group by k.id, a.id, o.id
  order by bool_or(r.reason = 'underage') desc nulls last, count(r.id) desc, k.id
  limit 100;
end;
$$;

create function public.moderate_comment(p_comment_id bigint, p_action text)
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
  perform 1 from public.profile_comments k where k.id = p_comment_id for update;
  if not found then
    raise exception 'comment_not_found';
  end if;
  if exists (select 1 from public.profile_comments k
             join public.characters a on a.id = k.author_id
             where k.id = p_comment_id and a.account_id = auth.uid()) then
    raise exception 'own_comment';
  end if;
  if p_action = 'hide' then
    update public.profile_comments set hidden = true where id = p_comment_id;
  elsif p_action = 'restore' then
    update public.profile_comments set hidden = false where id = p_comment_id;
  end if;
  update public.comment_reports set status = 'closed'
  where comment_id = p_comment_id and status = 'open';
  insert into private.moderation_actions (moderator_id, comment_id, action)
  values (auth.uid(), p_comment_id, p_action);
end;
$$;

-- 8. Droits ------------------------------------------------------------------------------------
revoke all on public.profile_banners, public.profile_moods, public.character_profiles,
  public.profile_comments, public.comment_reports from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.my_profile(uuid), public.public_profile(uuid),
  public.save_profile_draft(uuid, text, text, text), public.publish_profile(uuid),
  public.set_comments_open(uuid, boolean), public.post_comment(uuid, uuid, text),
  public.profile_comments_for(uuid), public.decide_comment(uuid, bigint, text),
  public.delete_comment(uuid, bigint), public.report_comment(bigint, text),
  public.comment_moderation_queue(), public.moderate_comment(bigint, text),
  public.report_player(uuid, text) from public, anon, authenticated;
grant execute on function public.my_profile(uuid), public.public_profile(uuid),
  public.save_profile_draft(uuid, text, text, text), public.publish_profile(uuid),
  public.set_comments_open(uuid, boolean), public.post_comment(uuid, uuid, text),
  public.profile_comments_for(uuid), public.decide_comment(uuid, bigint, text),
  public.delete_comment(uuid, bigint), public.report_comment(bigint, text),
  public.comment_moderation_queue(), public.moderate_comment(bigint, text),
  public.report_player(uuid, text) to authenticated;
