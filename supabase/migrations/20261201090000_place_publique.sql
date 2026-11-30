-- P1 — Place publique : joueurs connectés, et page métier avec présentation.
-- La présence est un signal envoyé par l'app toutes les minutes ; est « connecté » qui
-- l'a envoyé il y a moins d'une heure, pour que les joueurs restent affichés longtemps. Aucun chat. Les règles de visibilité sont celles
-- des profils : un personnage masqué ou bloqué n'apparaît pas.

-- 1. Tables ------------------------------------------------------------------------------
create table public.character_presence (
  character_id uuid primary key references public.characters (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.character_presence enable row level security;
create index character_presence_seen_idx on public.character_presence (seen_at);
comment on table public.character_presence is 'Dernier signal de présence d''un personnage. Écrit par touch_presence uniquement.';

create table public.job_presentations (
  character_id uuid primary key references public.characters (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 500),
  updated_at timestamptz not null default now()
);
alter table public.job_presentations enable row level security;
comment on table public.job_presentations is 'Texte de présentation du métier, affiché sur la page métier du joueur.';

-- 2. Présence --------------------------------------------------------------------------------
create function public.touch_presence(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  insert into public.character_presence (character_id) values (p_character_id)
  on conflict (character_id) do update set seen_at = now();
end;
$$;

-- Les joueurs connectés que le joueur a le droit de voir, 100 au plus.
create function public.online_players()
returns table (
  character_id uuid,
  first_name text,
  last_name text,
  sex text,
  job_key text,
  is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar ->> 'body', w.job_key,
         c.account_id = auth.uid()
  from public.character_presence p
  join public.characters c on c.id = p.character_id
  left join public.character_work w on w.character_id = c.id
  where p.seen_at > now() - interval '1 hour'
    and c.kind = 'player' and private.can_view(c.id)
    and private.my_character_id() is not null
  order by c.first_name, c.last_name, c.id
  limit 100
$$;

-- 3. Page métier -------------------------------------------------------------------------------
-- Le métier d'un joueur : ce qu'il vend, à quel prix, son texte de présentation.
create function public.job_page(p_character_id uuid)
returns table (
  character_id uuid,
  first_name text,
  last_name text,
  sex text,
  job_key text,
  presentation text,
  price_cents bigint,
  effects jsonb,
  offering boolean,
  is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar ->> 'body', w.job_key,
         coalesce(jp.body, ''), j.service_price_cents,
         (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
          where e.job_key = j.key and e.target = 'buyer'),
         w.available_until is not null and w.available_until > now(),
         c.account_id = auth.uid()
  from public.characters c
  join public.character_work w on w.character_id = c.id
  join public.jobs j on j.key = w.job_key
  left join public.job_presentations jp on jp.character_id = c.id
  where c.id = p_character_id and private.can_view(c.id)
$$;

create function public.save_job_presentation(p_character_id uuid, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text;
begin
  perform private.lock_own_character(p_character_id);
  if not exists (select 1 from public.character_work w where w.character_id = p_character_id) then
    raise exception 'no_job';
  end if;
  v_body := private.clean_text(p_body, 500);
  insert into public.job_presentations (character_id, body) values (p_character_id, v_body)
  on conflict (character_id) do update set body = excluded.body, updated_at = now();
end;
$$;

-- 4. Droits --------------------------------------------------------------------------------------
revoke all on public.character_presence, public.job_presentations from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.touch_presence(uuid), public.online_players(),
  public.job_page(uuid), public.save_job_presentation(uuid, text)
  from public, anon, authenticated;
grant execute on function public.touch_presence(uuid), public.online_players(),
  public.job_page(uuid), public.save_job_presentation(uuid, text) to authenticated;
