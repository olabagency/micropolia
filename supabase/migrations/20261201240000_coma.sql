-- P1 (préparation) — Coma. La mort et le coma eux-mêmes sont une fonction de P3 : rien ici ne
-- déclenche un coma. Cette migration prépare le terrain : un statut « coma », la page qui
-- s'affiche à la place du jeu, le résumé de vie, et la libération de l'âme (retrait définitif).
-- Toute action de jeu passe déjà par private.lock_own_character, qui n'accepte que les personnages
-- « active » : un personnage dans le coma est donc bloqué partout côté serveur, sans rien changer.

-- 1. Statut et date ----------------------------------------------------------------------------
alter table public.characters drop constraint characters_status_check;
alter table public.characters add constraint characters_status_check
  check (status in ('active', 'coma', 'retired'));
alter table public.characters add column coma_at timestamptz;
alter table public.characters add constraint characters_coma_at_check
  check (status <> 'coma' or coma_at is not null);

-- Les options de sortie du coma. Les prix sont des données ; « available » reste faux tant que
-- la monnaie correspondante (pièces d'or) n'existe pas dans le jeu.
create table public.coma_options (
  key text primary key check (key in ('leave', 'ghost')),
  price integer not null check (price >= 0),
  available boolean not null default false
);
alter table public.coma_options enable row level security;
insert into public.coma_options (key, price) values ('leave', 2), ('ghost', 10);

-- 2. Un compte dans le coma ne crée pas un autre personnage avant d'avoir libéré l'âme ---------------
create function private.refuse_second_character()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind = 'player' and new.account_id is not null and exists (
       select 1 from public.characters c
       where c.account_id = new.account_id and c.status = 'coma') then
    raise exception 'character_in_coma';
  end if;
  return new;
end;
$$;
create trigger characters_refuse_while_coma before insert on public.characters
  for each row execute function private.refuse_second_character();

-- 3. Mes personnages : le coma en fait partie (la page de coma en a besoin) --------------------------
drop function public.my_characters();
create function public.my_characters()
returns table (
  id uuid,
  first_name text,
  last_name text,
  avatar jsonb,
  age integer,
  next_birthday_at timestamptz,
  status text,
  coma_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar,
         floor(clock.year - c.birth_game_year)::integer,
         now() + make_interval(secs =>
           ((1 - mod(clock.year - c.birth_game_year, 1)) * clock.days * 86400)::double precision),
         c.status, c.coma_at
  from public.characters c
  cross join (
    select public.game_year(now()) as year, p.real_days_per_year as days
    from public.world_clock_periods p
    where p.starts_at <= now()
    order by p.starts_at desc
    limit 1
  ) as clock
  where c.account_id = (select auth.uid()) and c.status in ('active', 'coma')
$$;

-- 4. Entrée dans le coma : appelée par le serveur seulement (P3), jamais par un client -----------------
create function private.enter_coma(p_character_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.characters set status = 'coma', coma_at = now()
  where id = p_character_id and status = 'active' and kind = 'player';
  delete from public.character_presence where character_id = p_character_id;
end;
$$;

-- 5. Page de coma : résumé de vie et options --------------------------------------------------------------
create function public.coma_state(p_character_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.characters;
begin
  select * into v_char from public.characters c
  where c.id = p_character_id and c.account_id = (select auth.uid()) and c.status = 'coma';
  if not found then
    raise exception 'character_not_found';
  end if;
  return jsonb_build_object(
    'first_name', v_char.first_name,
    'last_name', v_char.last_name,
    'coma_at', v_char.coma_at,
    'age', floor(public.game_year(v_char.coma_at) - v_char.birth_game_year)::integer,
    'rank_key', private.level_key(private.citizenship_points(v_char.id)),
    'job_key', (select w.job_key from public.character_work w where w.character_id = v_char.id),
    'balance_cents', private.balance(v_char.id),
    'achievements', (select count(*) from public.character_achievements a
                     where a.character_id = v_char.id),
    'options', (select jsonb_agg(jsonb_build_object(
                  'key', o.key, 'price', o.price, 'available', o.available) order by o.key)
                from public.coma_options o));
end;
$$;

-- Libère l'âme : le personnage est retiré pour de bon et le compte peut en créer un nouveau.
-- Définitif : le joueur doit retaper le nom complet de son personnage.
create function public.release_soul(p_character_id uuid, p_confirm text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_char public.characters;
begin
  select * into v_char from public.characters c
  where c.id = p_character_id and c.account_id = (select auth.uid()) and c.status = 'coma'
  for update;
  if not found then
    raise exception 'character_not_found';
  end if;
  if private.name_key(coalesce(p_confirm, '')) is distinct from
     private.name_key(v_char.first_name || ' ' || v_char.last_name) then
    raise exception 'confirmation_mismatch';
  end if;
  update public.characters set status = 'retired' where id = v_char.id;
  delete from public.character_presence where character_id = v_char.id;
end;
$$;

-- 6. Droits ------------------------------------------------------------------------------------------------------
revoke all on public.coma_options from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.my_characters(), public.coma_state(uuid),
  public.release_soul(uuid, text) from public, anon, authenticated;
grant execute on function public.my_characters(), public.coma_state(uuid),
  public.release_soul(uuid, text) to authenticated;
