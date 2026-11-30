-- P0 — Fondations : comptes 18+, rôles, réglages du jeu et journal d'audit.
-- Règle générale : tout est refusé par défaut, puis chaque droit est donné explicitement.

-- 1. Droits par défaut -------------------------------------------------------
-- Supabase peut donner des droits larges aux rôles de l'API sur les nouveaux
-- objets. On les retire pour les objets créés par ce rôle de migration.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
-- EXECUTE est donné à PUBLIC globalement : le retrait doit l'être aussi.
alter default privileges revoke execute on functions from public;

-- Schéma jamais exposé par l'API : données internes et fonctions de trigger.
create schema private;
revoke all on schema private from public, anon, authenticated;
comment on schema private is 'Données et fonctions internes. Ne jamais ajouter aux schémas exposés par l''API.';

-- 2. Comptes -----------------------------------------------------------------
create table public.accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  adult_attested_at timestamptz not null,
  adult_attestation_method text not null check (adult_attestation_method in ('self_declaration')),
  created_at timestamptz not null default now()
);
alter table public.accounts enable row level security;
comment on table public.accounts is 'Compte réel, séparé des personnages. Aucune date de naissance n''est stockée.';
comment on column public.accounts.adult_attested_at is 'Date serveur de l''attestation 18+. C''est une déclaration, pas une vérification d''âge.';

create table public.account_roles (
  account_id uuid not null references public.accounts (id) on delete cascade,
  role text not null check (role in ('moderator', 'admin')),
  granted_at timestamptz not null default now(),
  primary key (account_id, role)
);
alter table public.account_roles enable row level security;
comment on table public.account_roles is 'Rôles d''équipe. Attribués côté serveur uniquement, jamais par le client.';

-- 3. Réglages du jeu ---------------------------------------------------------
create table public.game_config (
  key text not null check (key ~ '^[a-z][a-z0-9_.]*$'),
  version integer not null check (version > 0),
  value jsonb not null,
  description text not null,
  created_at timestamptz not null default now(),
  primary key (key, version)
);
alter table public.game_config enable row level security;
comment on table public.game_config is 'Réglages versionnés. Un changement ajoute une version ; aucune règle chiffrée dans le code. Ne jamais y mettre de secret.';

-- 4. Journal d'audit ---------------------------------------------------------
create table private.audit_log (
  id bigint generated always as identity primary key,
  account_id uuid references public.accounts (id) on delete set null,
  action text not null check (action ~ '^[a-z][a-z0-9_.]*$'),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table private.audit_log enable row level security;
create index audit_log_account_id_idx on private.audit_log (account_id);
comment on table private.audit_log is 'Journal des actions sensibles. Ni e-mail, ni texte libre, ni secret dans details.';

-- 5. Droits et politiques ----------------------------------------------------
-- Retrait explicite, au cas où des droits auraient été donnés à la création.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;

grant select on public.accounts, public.account_roles, public.game_config to authenticated;

create policy "Lire son propre compte" on public.accounts
  for select to authenticated
  using (id = (select auth.uid()));

create policy "Lire ses propres rôles" on public.account_roles
  for select to authenticated
  using (account_id = (select auth.uid()));

create policy "Lire les réglages du jeu" on public.game_config
  for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));

-- 6. Porte 18+ à l'inscription -----------------------------------------------
-- Le client peut seulement déclarer qu'il a 18 ans ou plus. Le serveur refuse
-- l'inscription sans cette déclaration, et fixe lui-même la date et la méthode.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data -> 'adult_attested' is distinct from 'true'::jsonb then
    raise exception 'adult_attestation_required' using errcode = 'check_violation';
  end if;

  insert into public.accounts (id, adult_attested_at, adult_attestation_method)
  values (new.id, now(), 'self_declaration');

  insert into private.audit_log (account_id, action)
  values (new.id, 'account.created');

  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
comment on function private.handle_new_user() is 'Crée le compte à l''inscription, ou la refuse sans attestation 18+.';

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
