-- P1 (début) — Horloge du monde, identités et création de personnage.

-- 1. Horloge du monde ----------------------------------------------------------
-- Le temps est découpé en périodes : changer de rythme ajoute une période qui
-- reprend là où la précédente s'arrête. Personne ne vieillit rétroactivement.
create table public.world_clock_periods (
  id integer generated always as identity primary key,
  starts_at timestamptz not null unique,
  game_year_at_start numeric not null,
  real_days_per_year numeric not null check (real_days_per_year > 0)
);
alter table public.world_clock_periods enable row level security;
comment on table public.world_clock_periods is 'Périodes de l''horloge du jeu. On ajoute des lignes, on ne réécrit pas le passé.';

insert into public.world_clock_periods (starts_at, game_year_at_start, real_days_per_year)
values (now(), 2150, 3);

-- Année du jeu, avec sa fraction, à un instant donné.
create function public.game_year(p_at timestamptz default now())
returns numeric
language sql
stable
set search_path = ''
as $$
  select c.game_year_at_start
         + extract(epoch from (p_at - c.starts_at)) / (c.real_days_per_year * 86400)
  from public.world_clock_periods c
  where c.starts_at <= p_at
  order by c.starts_at desc
  limit 1
$$;

insert into public.game_config (key, version, value, description)
values ('character.max_per_account', 1, '3', 'Nombre maximal de personnages actifs par compte.');

-- 2. Identités ----------------------------------------------------------------
create table public.parties (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('character')),
  created_at timestamptz not null default now()
);
alter table public.parties enable row level security;
comment on table public.parties is 'Identité commune à tout ce qui pourra posséder ou signer : personnages, puis sociétés, factions, successions.';

-- Forme d'un nom utilisée pour comparer : sans majuscules, accents ni séparateurs.
create function private.name_key(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select translate(
    lower(replace(replace(p_name, 'Œ', 'oe'), 'œ', 'oe')),
    'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŸ-''',
    'aaaaaaceeeeiiiinoooooouuuuyyaaaaaaceeeeiiiinoooooouuuuyy  '
  )
$$;

create table public.characters (
  id uuid primary key references public.parties (id) on delete restrict,
  account_id uuid references public.accounts (id) on delete set null,
  kind text not null check (kind in ('player', 'npc')),
  status text not null default 'active' check (status in ('active', 'retired')),
  first_name text not null,
  last_name text not null,
  avatar jsonb not null,
  birth_game_year numeric not null,
  created_at timestamptz not null default now(),
  check (kind = 'player' or account_id is null)
);
alter table public.characters enable row level security;
create index characters_account_id_idx on public.characters (account_id);
create unique index characters_active_name_idx
  on public.characters (private.name_key(first_name || ' ' || last_name))
  where status = 'active';
comment on table public.characters is 'Personnages. Écrits uniquement par des fonctions serveur.';
comment on column public.characters.avatar is 'Apparence. avatar->>''body'' donne le sexe choisi (male ou female) ; vide pour un personnage retiré.';
comment on column public.characters.birth_game_year is 'Année de naissance dans le jeu, avec sa fraction. L''âge s''en déduit.';

-- 3. Listes autorisées ----------------------------------------------------------
create table private.reserved_name_terms (
  term text primary key check (term = lower(term))
);
alter table private.reserved_name_terms enable row level security;
comment on table private.reserved_name_terms is 'Mots interdits dans un nom, sans accents. Complétée par la modération.';
insert into private.reserved_name_terms (term) values
  ('admin'), ('administrateur'), ('administratrice'), ('moderateur'), ('moderatrice'),
  ('moderation'), ('micropolia'), ('systeme'), ('support'), ('officiel'), ('officielle'), ('pnj');

create table private.avatar_options (
  layer text not null,
  option_key text not null,
  primary key (layer, option_key)
);
alter table private.avatar_options enable row level security;
comment on table private.avatar_options is 'Choix d''apparence autorisés. Doit correspondre à src/features/character/avatar.ts (vérifié par un test).';
insert into private.avatar_options (layer, option_key)
select layer, unnest(options)
from (values
  ('body', array['male', 'female']),
  ('build', array['slim', 'average', 'strong']),
  ('skin', array['porcelain', 'peach', 'sand', 'honey', 'amber', 'bronze', 'cocoa', 'ebony']),
  ('underwearColor', array['black', 'white', 'grey', 'navy', 'burgundy', 'teal', 'violet', 'pink']),
  ('face', array['oval', 'round', 'square', 'pointed']),
  ('details', array['none', 'blush', 'freckles', 'mole']),
  ('nose', array['small', 'straight', 'wide']),
  ('mouth', array['smile', 'grin', 'neutral', 'smirk', 'full']),
  ('brows', array['soft', 'straight', 'arched', 'thick']),
  ('eyes', array['almond', 'round', 'narrow', 'soft']),
  ('eyeColor', array['brown', 'hazel', 'green', 'blue', 'grey', 'black', 'violet']),
  ('hair', array['swept', 'short', 'buzz', 'curly', 'afro', 'bob', 'long', 'wavy', 'ponytail',
                 'bun', 'none']),
  ('hairColor', array['black', 'darkBrown', 'brown', 'chestnut', 'blond', 'platinum', 'red',
                      'silver', 'blue', 'violet', 'pink']),
  ('facialHair', array['none', 'stubble', 'mustache', 'goatee', 'beard']),
  ('glasses', array['none', 'round', 'rectangle', 'bold']),
  ('accessory', array['none', 'studs', 'hoops', 'necklace']),
  ('background', array['lilac', 'sky', 'mint', 'peach', 'rose'])
) as catalog(layer, options);

-- 4. Création de personnage -----------------------------------------------------
create function private.clean_name(p_name text)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_name text := regexp_replace(
    btrim(replace(normalize(coalesce(p_name, ''), nfc), '’', '''')), ' +', ' ', 'g');
begin
  if char_length(v_name) not between 2 and 24
     or v_name !~ '^[A-Za-zÀ-ÖØ-öø-ÿŒœŸ]+([ ''-][A-Za-zÀ-ÖØ-öø-ÿŒœŸ]+)*$' then
    raise exception 'invalid_name';
  end if;
  if exists (
    select 1 from private.reserved_name_terms r
    where r.term = any (string_to_array(private.name_key(v_name), ' '))
  ) then
    raise exception 'reserved_name';
  end if;
  return v_name;
end;
$$;

create function public.create_character(
  p_first_name text,
  p_last_name text,
  p_avatar jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account uuid := auth.uid();
  v_first text;
  v_last text;
  v_max integer;
  v_age integer;
  v_id uuid;
begin
  -- Le verrou empêche deux créations simultanées de dépasser la limite.
  perform 1 from public.accounts a where a.id = v_account for update;
  if not found then
    raise exception 'account_required';
  end if;

  select (c.value #>> '{}')::integer into strict v_max
  from public.game_config c where c.key = 'character.max_per_account'
  order by c.version desc limit 1;

  if (select count(*) from public.characters c
      where c.account_id = v_account and c.status = 'active') >= v_max then
    raise exception 'character_limit_reached';
  end if;

  v_first := private.clean_name(p_first_name);
  v_last := private.clean_name(p_last_name);

  -- Exactement une valeur autorisée par couche, et aucune autre clé.
  if p_avatar is null or jsonb_typeof(p_avatar) <> 'object' then
    raise exception 'invalid_avatar';
  end if;
  if (select count(*) from jsonb_object_keys(p_avatar))
       <> (select count(distinct o.layer) from private.avatar_options o)
     or exists (
       select 1 from (select distinct o.layer from private.avatar_options o) l
       where not exists (
         select 1 from private.avatar_options o
         where o.layer = l.layer
           and to_jsonb(o.option_key) = p_avatar -> l.layer
       )
     ) then
    raise exception 'invalid_avatar';
  end if;

  select (c.value #>> '{}')::integer into strict v_age
  from public.game_config c where c.key = 'character.starting_age'
  order by c.version desc limit 1;

  insert into public.parties (kind) values ('character') returning id into v_id;

  begin
    insert into public.characters
      (id, account_id, kind, first_name, last_name, avatar, birth_game_year)
    values
      (v_id, v_account, 'player', v_first, v_last, p_avatar,
       public.game_year(now()) - v_age);
  exception when unique_violation then
    raise exception 'name_taken';
  end;

  insert into private.audit_log (account_id, action, details)
  values (v_account, 'character.created', jsonb_build_object('character_id', v_id));

  return v_id;
end;
$$;

-- Les personnages du joueur connecté, avec l'âge calculé par le serveur.
create function public.my_characters()
returns table (
  id uuid,
  first_name text,
  last_name text,
  avatar jsonb,
  age integer,
  next_birthday_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar,
         floor(clock.year - c.birth_game_year)::integer,
         now() + make_interval(secs =>
           ((1 - mod(clock.year - c.birth_game_year, 1)) * clock.days * 86400)::double precision)
  from public.characters c
  cross join (
    select public.game_year(now()) as year, p.real_days_per_year as days
    from public.world_clock_periods p
    where p.starts_at <= now()
    order by p.starts_at desc
    limit 1
  ) as clock
  where c.account_id = (select auth.uid()) and c.status = 'active'
  order by c.created_at, c.id
$$;

-- 5. Effacement d'un compte -----------------------------------------------------
-- Le personnage reste dans l'histoire de la cité, sans lien ni texte du joueur.
create function private.pseudonymise_characters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.characters
  set status = 'retired', first_name = 'Ancien', last_name = 'Micropolitain',
      avatar = '{}'::jsonb, account_id = null
  where account_id = old.id;
  return old;
end;
$$;

create trigger before_account_delete
  before delete on public.accounts
  for each row execute function private.pseudonymise_characters();

-- 6. Droits et politiques -------------------------------------------------------
revoke all on public.world_clock_periods, public.parties, public.characters from anon, authenticated;
revoke all on private.reserved_name_terms, private.avatar_options from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.game_year(timestamptz), public.my_characters(),
  public.create_character(text, text, jsonb) from public, anon, authenticated;

grant select on public.world_clock_periods, public.characters to authenticated;
grant execute on function public.game_year(timestamptz), public.my_characters(),
  public.create_character(text, text, jsonb) to authenticated;

create policy "Lire l'horloge" on public.world_clock_periods
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));

create policy "Lire ses personnages" on public.characters
  for select to authenticated
  using (account_id = (select auth.uid()));
