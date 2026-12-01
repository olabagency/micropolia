-- P1 — Profil enrichi : texte mis en forme, images collées, et leur modération.
-- Le contenu est un document structuré (format de l'éditeur TipTap/ProseMirror) que le serveur
-- VALIDE nœud par nœud : types et marques autorisés, attributs connus, taille et profondeur
-- bornées, mots interdits, aucun lien. Jamais de HTML. Une image n'est jamais un lien externe :
-- elle est stockée ici (WebP seulement, taille bornée) et le document n'y renvoie que par son
-- identifiant. Une image publiée n'est vue des autres qu'après l'accord d'un modérateur ; son
-- propriétaire la voit tout de suite.

-- 1. Images ------------------------------------------------------------------------------------
create table public.profile_images (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.characters (id) on delete cascade,
  data text not null check (data ~ '^[A-Za-z0-9+/]+={0,2}$' and char_length(data) <= 560000),
  size_bytes integer not null check (size_bytes between 1 and 420000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.accounts (id) on delete set null
);
alter table public.profile_images enable row level security;
create index profile_images_owner_idx on public.profile_images (owner_id, created_at);
create index profile_images_decided_by_idx on public.profile_images (decided_by);
create index profile_images_pending_idx on public.profile_images (status) where status = 'pending';
comment on table public.profile_images is 'Images collées dans un profil, en WebP base64. Lues uniquement par les fonctions.';

alter table public.character_profiles add column draft_doc jsonb
  check (draft_doc is null or jsonb_typeof(draft_doc) = 'object');
alter table public.character_profiles add column doc jsonb
  check (doc is null or jsonb_typeof(doc) = 'object');

-- Le journal des décisions accepte les images, et les décisions « approuver » et « refuser ».
alter table private.moderation_actions add column image_id uuid;
alter table private.moderation_actions drop constraint moderation_actions_target_check;
alter table private.moderation_actions add constraint moderation_actions_target_check
  check (target_character_id is not null or comment_id is not null or image_id is not null);
alter table private.moderation_actions drop constraint moderation_actions_action_check;
alter table private.moderation_actions add constraint moderation_actions_action_check
  check (action in ('hide', 'restore', 'dismiss', 'approve', 'reject'));

insert into public.journal_event_types (key, category, sort_order) values
  ('image_approved', 'social', 19), ('image_rejected', 'social', 20);

create function private.journal_image()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.add_journal(new.owner_id,
    case new.status when 'approved' then 'image_approved' else 'image_rejected' end,
    '{}'::jsonb, null, coalesce(new.decided_at, now()));
  return new;
end;
$$;
create trigger profile_images_journal after update of status on public.profile_images
  for each row when (old.status = 'pending' and new.status in ('approved', 'rejected'))
  execute function private.journal_image();

-- 2. Validation d'un document ---------------------------------------------------------------------
-- Un nœud est-il permis ? Types, clés, marques et attributs : liste blanche, rien d'autre.
create function private.doc_node_ok(p_node jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_type text;
  v_attrs jsonb;
  v_key text;
  v_mark jsonb;
begin
  if jsonb_typeof(p_node) is distinct from 'object' then
    return false;
  end if;
  v_type := p_node ->> 'type';
  if v_type is null or v_type not in ('doc', 'paragraph', 'heading', 'bulletList', 'orderedList',
       'listItem', 'blockquote', 'horizontalRule', 'hardBreak', 'text', 'image') then
    return false;
  end if;
  for v_key in select jsonb_object_keys(p_node) loop
    if v_key not in ('type', 'content', 'text', 'marks', 'attrs') then
      return false;
    end if;
  end loop;

  if v_type = 'text' then
    if jsonb_typeof(p_node -> 'text') is distinct from 'string' or p_node ? 'content'
       or p_node ? 'attrs' then
      return false;
    end if;
    if p_node ? 'marks' then
      if jsonb_typeof(p_node -> 'marks') is distinct from 'array' then
        return false;
      end if;
      for v_mark in select * from jsonb_array_elements(p_node -> 'marks') loop
        if jsonb_typeof(v_mark) is distinct from 'object'
           or (v_mark ->> 'type') is null
           or (v_mark ->> 'type') not in ('bold', 'italic', 'underline', 'strike', 'code')
           or exists (select 1 from jsonb_object_keys(v_mark) k where k <> 'type') then
          return false;
        end if;
      end loop;
    end if;
  else
    if p_node ? 'text' or p_node ? 'marks' then
      return false;
    end if;
    if v_type in ('horizontalRule', 'hardBreak', 'image') and p_node ? 'content' then
      return false;
    end if;
    if p_node ? 'content' and jsonb_typeof(p_node -> 'content') is distinct from 'array' then
      return false;
    end if;
  end if;

  v_attrs := case when jsonb_typeof(p_node -> 'attrs') = 'object' then p_node -> 'attrs' else '{}'::jsonb end;
  if p_node ? 'attrs' and jsonb_typeof(p_node -> 'attrs') not in ('object', 'null') then
    return false;
  end if;
  for v_key in select jsonb_object_keys(v_attrs) loop
    if not (case v_type
              when 'paragraph' then v_key = 'textAlign'
              when 'heading' then v_key in ('level', 'textAlign')
              when 'orderedList' then v_key in ('start', 'type')
              when 'image' then v_key = 'imageId'
              else false end) then
      return false;
    end if;
  end loop;
  if v_attrs ? 'textAlign' and coalesce(v_attrs ->> 'textAlign', 'left') not in ('left', 'center', 'right') then
    return false;
  end if;
  if v_type = 'heading' and coalesce(v_attrs ->> 'level', '') not in ('2', '3') then
    return false;
  end if;
  if v_type = 'orderedList' and v_attrs ? 'start'
     and coalesce(v_attrs ->> 'start', '1') !~ '^[0-9]{1,3}$' then
    return false;
  end if;
  if v_type = 'orderedList' and v_attrs ? 'type' and jsonb_typeof(v_attrs -> 'type') <> 'null' then
    return false;
  end if;
  if v_type = 'image' and coalesce(v_attrs ->> 'imageId', '')
     !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return true;
end;
$$;

-- Vérifie tout un document ; lève une erreur au premier défaut. Renvoie son texte brut.
create function private.check_doc(p_doc jsonb, p_owner uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_nodes integer;
  v_ok boolean;
  v_depth integer;
  v_chars integer;
  v_text text;
  v_images uuid[];
begin
  if jsonb_typeof(p_doc) is distinct from 'object' or p_doc ->> 'type' is distinct from 'doc' then
    raise exception 'invalid_doc';
  end if;
  if char_length(p_doc::text) > 80000 then
    raise exception 'doc_too_large';
  end if;
  with recursive walk(node, depth) as (
    select p_doc, 0
    union all
    select child, w.depth + 1
    from walk w,
         jsonb_array_elements(case when jsonb_typeof(w.node -> 'content') = 'array'
                                   then w.node -> 'content' else '[]'::jsonb end) child
    where w.depth < 12
  )
  select count(*), coalesce(bool_and(private.doc_node_ok(node)), true), coalesce(max(depth), 0),
         coalesce(sum(char_length(node ->> 'text')), 0),
         coalesce(string_agg(node ->> 'text', ' ') filter (where node ->> 'type' = 'text'), '')
  into v_nodes, v_ok, v_depth, v_chars, v_text
  from walk;
  if not v_ok then
    raise exception 'invalid_doc';
  end if;
  if v_depth > 8 or v_nodes > 1500 then
    raise exception 'doc_too_large';
  end if;
  if v_chars > 5000 then
    raise exception 'text_too_long';
  end if;
  perform private.clean_text(v_text, 20000); -- mots interdits, liens, caractères de contrôle

  with recursive walk(node, depth) as (
    select p_doc, 0
    union all
    select child, w.depth + 1
    from walk w,
         jsonb_array_elements(case when jsonb_typeof(w.node -> 'content') = 'array'
                                   then w.node -> 'content' else '[]'::jsonb end) child
    where w.depth < 12
  )
  select coalesce(array_agg(distinct (node -> 'attrs' ->> 'imageId')::uuid), '{}')
  into v_images
  from walk where node ->> 'type' = 'image';
  if cardinality(v_images) > 6 then
    raise exception 'too_many_images';
  end if;
  if (select count(*) from public.profile_images i
      where i.id = any (v_images) and i.owner_id = p_owner and i.status <> 'rejected')
     <> cardinality(v_images) then
    raise exception 'image_not_found';
  end if;
  return v_text;
end;
$$;

-- 3. Images : envoi, lecture, suppression ------------------------------------------------------------
-- p_data : image WebP encodée en base64, sans préfixe « data: ». Le navigateur la redimensionne ;
-- le serveur refuse tout autre format, toute image trop lourde, et limite le rythme.
create function public.upload_profile_image(p_character_id uuid, p_data text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_head bytea;
  v_id uuid;
begin
  perform private.lock_own_character(p_character_id);
  if p_data is null or p_data !~ '^[A-Za-z0-9+/]+={0,2}$' or char_length(p_data) < 24 then
    raise exception 'invalid_image';
  end if;
  if char_length(p_data) > 560000 then
    raise exception 'image_too_large';
  end if;
  -- Signature d'un fichier WebP : « RIFF », 4 octets de taille, « WEBP ».
  v_head := decode(substr(p_data, 1, 16), 'base64');
  if convert_from(substring(v_head from 1 for 4), 'LATIN1') <> 'RIFF'
     or convert_from(substring(v_head from 9 for 4), 'LATIN1') <> 'WEBP' then
    raise exception 'invalid_image';
  end if;
  if (select count(*) from public.profile_images i
      where i.owner_id = p_character_id and i.status <> 'rejected') >= 20 then
    raise exception 'too_many_images';
  end if;
  if (select count(*) from public.profile_images i
      where i.owner_id = p_character_id and i.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_uploads';
  end if;
  insert into public.profile_images (owner_id, data, size_bytes)
  values (p_character_id, p_data, (char_length(p_data) * 3) / 4)
  returning id into v_id;
  return v_id;
end;
$$;

-- Le contenu d'une image : à son propriétaire et aux modérateurs toujours ; aux autres seulement
-- une fois approuvée, et si le propriétaire leur est visible.
create function public.profile_image_data(p_image_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select i.data
  from public.profile_images i
  join public.characters c on c.id = i.owner_id
  where i.id = p_image_id
    and (c.account_id = (select auth.uid())
         or private.is_moderator()
         or (i.status = 'approved' and private.can_view(i.owner_id)))
$$;

create function public.my_profile_images(p_character_id uuid)
returns table (id uuid, status text, size_bytes integer, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.status, i.size_bytes, i.created_at
  from public.profile_images i
  join public.characters c on c.id = i.owner_id
  where i.owner_id = p_character_id and c.account_id = (select auth.uid())
  order by i.created_at desc
$$;

-- 4. Document du profil --------------------------------------------------------------------------------
-- Brouillon et version publiée. Crée la ligne au premier appel.
create function public.my_profile_doc(p_character_id uuid)
returns table (draft_doc jsonb, doc jsonb, draft_bio text, bio text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_profiles (character_id) values (p_character_id)
  on conflict do nothing;
  return query
  select p.draft_doc, p.doc, p.draft_bio, p.bio
  from public.character_profiles p where p.character_id = p_character_id;
end;
$$;

-- Enregistre le brouillon : bannière, humeur et document. Retire aussi les images abandonnées.
create function public.save_profile(p_character_id uuid, p_banner text, p_mood text, p_doc jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_text text;
begin
  perform private.lock_own_character(p_character_id);
  if not exists (select 1 from public.profile_banners b where b.key = p_banner)
     or (p_mood is not null and not exists (select 1 from public.profile_moods m where m.key = p_mood))
  then
    raise exception 'invalid_choice';
  end if;
  v_text := private.check_doc(p_doc, p_character_id);
  insert into public.character_profiles (character_id, draft_banner, draft_mood, draft_doc, draft_bio)
  values (p_character_id, p_banner, p_mood, p_doc, left(v_text, 500))
  on conflict (character_id) do update
    set draft_banner = excluded.draft_banner, draft_mood = excluded.draft_mood,
        draft_doc = excluded.draft_doc, draft_bio = excluded.draft_bio, updated_at = now();
  -- Images envoyées puis retirées du texte : on les supprime, sauf celles du brouillon ou de la
  -- version publiée, et les toutes récentes (pas encore posées dans le document).
  delete from public.profile_images i
  where i.owner_id = p_character_id and i.created_at < now() - interval '10 minutes'
    and position(i.id::text in coalesce(p_doc::text, '')) = 0
    and position(i.id::text in coalesce((select p.doc::text from public.character_profiles p
                                         where p.character_id = p_character_id), '')) = 0;
end;
$$;

-- La publication copie aussi le document, après l'avoir re-vérifié (images refusées, mots interdits).
create or replace function public.publish_profile(p_character_id uuid)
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
  if v_profile.draft_doc is not null then
    perform private.check_doc(v_profile.draft_doc, p_character_id);
  end if;
  update public.character_profiles
  set banner = draft_banner, mood = draft_mood,
      bio = private.clean_text(draft_bio, 500),
      doc = draft_doc,
      published_at = now(), updated_at = now()
  where character_id = p_character_id;
end;
$$;

-- Document publié, tel que le voient les autres (images non approuvées : à eux de le montrer).
create function public.public_profile_doc(p_character_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select p.doc
  from public.character_profiles p
  where p.character_id = p_character_id and p.published_at is not null
    and private.can_view(p_character_id)
$$;

-- 5. Modération des images -------------------------------------------------------------------------------
-- Images en attente qui figurent dans un profil PUBLIÉ : seules celles-là sont visibles des autres.
create function public.image_moderation_queue()
returns table (image_id uuid, owner_name text, size_bytes integer, created_at timestamptz)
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
  select i.id, c.first_name || ' ' || c.last_name, i.size_bytes, i.created_at
  from public.profile_images i
  join public.characters c on c.id = i.owner_id
  join public.character_profiles p on p.character_id = i.owner_id
  where i.status = 'pending' and p.doc is not null
    and position(i.id::text in p.doc::text) > 0
  order by i.created_at, i.id
  limit 50;
end;
$$;

create function public.moderate_image(p_image_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderator_required';
  end if;
  if p_action is null or p_action not in ('approve', 'reject') then
    raise exception 'invalid_action';
  end if;
  perform 1 from public.profile_images i where i.id = p_image_id for update;
  if not found then
    raise exception 'image_not_found';
  end if;
  if exists (select 1 from public.profile_images i
             join public.characters c on c.id = i.owner_id
             where i.id = p_image_id and c.account_id = auth.uid()) then
    raise exception 'own_image';
  end if;
  update public.profile_images
  set status = case p_action when 'approve' then 'approved' else 'rejected' end,
      decided_at = now(), decided_by = auth.uid()
  where id = p_image_id;
  insert into private.moderation_actions (moderator_id, image_id, action)
  values (auth.uid(), p_image_id, p_action);
end;
$$;

-- 6. Gestes reçus et envoyés, par type ---------------------------------------------------------------------
create function public.my_interaction_totals(p_character_id uuid)
returns table (type text, received bigint, sent bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select t.key,
         (select count(*) from public.interactions i
          where i.receiver_id = p_character_id and i.type = t.key),
         (select count(*) from public.interactions i
          where i.sender_id = p_character_id and i.type = t.key)
  from public.interaction_types t
  where exists (select 1 from public.characters c
                where c.id = p_character_id and c.account_id = (select auth.uid()))
  order by t.sort_order
$$;

-- 7. Droits ----------------------------------------------------------------------------------------------------
revoke all on public.profile_images from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.upload_profile_image(uuid, text), public.profile_image_data(uuid),
  public.my_profile_images(uuid), public.my_profile_doc(uuid),
  public.save_profile(uuid, text, text, jsonb), public.publish_profile(uuid),
  public.public_profile_doc(uuid), public.image_moderation_queue(),
  public.moderate_image(uuid, text), public.my_interaction_totals(uuid)
  from public, anon, authenticated;
grant execute on function public.upload_profile_image(uuid, text), public.profile_image_data(uuid),
  public.my_profile_images(uuid), public.my_profile_doc(uuid),
  public.save_profile(uuid, text, text, jsonb), public.publish_profile(uuid),
  public.public_profile_doc(uuid), public.image_moderation_queue(),
  public.moderate_image(uuid, text), public.my_interaction_totals(uuid) to authenticated;
