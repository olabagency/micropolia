-- P1 — Logement locatif : loyer chaque jour à minuit, impayés et expulsion.

alter table public.ledger_transactions drop constraint ledger_transactions_kind_check;
alter table public.ledger_transactions add constraint ledger_transactions_kind_check
  check (kind in ('starting_grant', 'salary', 'purchase', 'service', 'rent'));

create table public.housing_types (
  key text primary key,
  sort_order integer not null,
  daily_rent_cents bigint not null check (daily_rent_cents > 0),
  rest_cooldown_minutes integer not null check (rest_cooldown_minutes > 0)
);
alter table public.housing_types enable row level security;

create table public.housing_effects (
  housing_key text not null references public.housing_types (key) on delete cascade,
  need_key text not null references public.need_types (key),
  delta numeric not null check (delta > 0 and delta <= 100),
  primary key (housing_key, need_key)
);
alter table public.housing_effects enable row level security;
comment on table public.housing_effects is 'Ce qu''apporte une nuit de repos chez soi.';

insert into public.housing_types (key, sort_order, daily_rent_cents, rest_cooldown_minutes) values
  ('dorm', 1, 500, 480), ('studio', 2, 1000, 480), ('flat', 3, 1800, 480);
insert into public.housing_effects (housing_key, need_key, delta) values
  ('dorm', 'energy', 40),
  ('studio', 'energy', 60), ('studio', 'morale', 10),
  ('flat', 'energy', 80), ('flat', 'morale', 20), ('flat', 'hygiene', 15);

create table public.leases (
  character_id uuid primary key references public.characters (id) on delete cascade,
  housing_key text not null references public.housing_types (key),
  paid_through date not null,
  unpaid_days integer not null default 0 check (unpaid_days >= 0)
);
alter table public.leases enable row level security;
create index leases_housing_key_idx on public.leases (housing_key);
comment on column public.leases.paid_through is 'Dernier jour (Paris) dont le loyer a été traité.';

-- Le délai de repos suit le personnage : déménager ne le remet pas à zéro.
create table public.home_rests (
  character_id uuid primary key references public.characters (id) on delete cascade,
  available_at timestamptz not null
);
alter table public.home_rests enable row level security;

-- Historique des impayés : il servira de preuve aux secrets (P3).
create table public.rent_arrears (
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters (id) on delete restrict,
  housing_key text not null references public.housing_types (key),
  amount_cents bigint not null check (amount_cents > 0),
  due_on date not null,
  paid_at timestamptz,
  unique (character_id, due_on)
);
alter table public.rent_arrears enable row level security;
create index rent_arrears_housing_key_idx on public.rent_arrears (housing_key);

create function private.balance(p_character_id uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(e.amount_cents), 0)::bigint
  from public.ledger_accounts a
  join public.ledger_entries e on e.account_id = a.id
  where a.party_id = p_character_id
$$;

create function private.pay_to_city(p_character_id uuid, p_amount bigint)
returns void
language sql
set search_path = ''
as $$
  select private.transfer(
    'rent',
    (select a.id from public.ledger_accounts a where a.party_id = p_character_id),
    (select a.id from public.ledger_accounts a where a.kind = 'sink'),
    p_amount)
$$;

create function public.move_in(p_character_id uuid, p_housing_key text, p_expected_rent bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_home public.housing_types;
begin
  perform private.lock_own_character(p_character_id);
  select * into v_home from public.housing_types h where h.key = p_housing_key;
  if not found then
    raise exception 'unknown_home';
  end if;
  if v_home.daily_rent_cents is distinct from p_expected_rent then
    raise exception 'price_changed';
  end if;
  if exists (select 1 from public.leases l
             where l.character_id = p_character_id and l.housing_key = p_housing_key) then
    raise exception 'already_home';
  end if;
  if exists (select 1 from public.rent_arrears r
             where r.character_id = p_character_id and r.paid_at is null) then
    raise exception 'rent_debt';
  end if;
  -- La première journée se paie à l'entrée.
  perform private.pay_to_city(p_character_id, v_home.daily_rent_cents);
  insert into public.leases (character_id, housing_key, paid_through)
  values (p_character_id, p_housing_key, (now() at time zone 'Europe/Paris')::date)
  on conflict (character_id) do update
  set housing_key = excluded.housing_key, paid_through = excluded.paid_through, unpaid_days = 0;
end;
$$;

create function public.move_out(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  delete from public.leases where character_id = p_character_id;
  if not found then
    raise exception 'no_home';
  end if;
end;
$$;

create function public.pay_rent_debt(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_debt bigint;
begin
  perform private.lock_own_character(p_character_id);
  select sum(r.amount_cents) into v_debt from public.rent_arrears r
  where r.character_id = p_character_id and r.paid_at is null;
  if v_debt is null then
    raise exception 'no_debt';
  end if;
  perform private.pay_to_city(p_character_id, v_debt);
  update public.rent_arrears set paid_at = now()
  where character_id = p_character_id and paid_at is null;
  update public.leases set unpaid_days = 0 where character_id = p_character_id;
end;
$$;

create function public.rest_at_home(p_character_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_home public.housing_types;
begin
  perform private.lock_own_character(p_character_id);
  select h.* into v_home from public.leases l join public.housing_types h on h.key = l.housing_key
  where l.character_id = p_character_id;
  if not found then
    raise exception 'no_home';
  end if;
  if exists (select 1 from public.home_rests r
             where r.character_id = p_character_id and r.available_at > now()) then
    raise exception 'action_cooling_down';
  end if;
  if not exists (select 1 from public.housing_effects e
                 where e.housing_key = v_home.key
                   and private.current_need(p_character_id, e.need_key) < 99) then
    raise exception 'nothing_to_gain';
  end if;
  perform private.change_needs(p_character_id,
    (select jsonb_object_agg(e.need_key, e.delta) from public.housing_effects e
     where e.housing_key = v_home.key));
  insert into public.home_rests (character_id, available_at)
  values (p_character_id, now() + make_interval(mins => v_home.rest_cooldown_minutes))
  on conflict (character_id) do update set available_at = excluded.available_at;
end;
$$;

-- Un loyer par minuit non traité (7 au plus après une panne). Sans argent, il devient
-- un impayé ; au troisième de suite, le bail prend fin. La dette reste due.
create function private.collect_rents(p_now timestamptz default now())
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Europe/Paris')::date;
  v_lease record;
  v_day date;
  v_unpaid integer;
  v_count integer := 0;
begin
  for v_lease in
    select l.character_id, l.housing_key, l.paid_through, l.unpaid_days, h.daily_rent_cents
    from public.leases l
    join public.housing_types h on h.key = l.housing_key
    join public.characters c on c.id = l.character_id and c.status = 'active'
    where l.paid_through < v_today
    order by l.character_id
    for update of c, l skip locked
  loop
    v_unpaid := v_lease.unpaid_days;
    for v_day in
      select d::date from generate_series(
        greatest(v_lease.paid_through + 1, v_today - 6)::timestamp, v_today::timestamp,
        interval '1 day') d
    loop
      if private.balance(v_lease.character_id) >= v_lease.daily_rent_cents then
        perform private.pay_to_city(v_lease.character_id, v_lease.daily_rent_cents);
        v_unpaid := 0;
      else
        insert into public.rent_arrears (character_id, housing_key, amount_cents, due_on)
        values (v_lease.character_id, v_lease.housing_key, v_lease.daily_rent_cents, v_day)
        on conflict (character_id, due_on) do nothing;
        v_unpaid := v_unpaid + 1;
      end if;
      exit when v_unpaid >= 3;
    end loop;
    if v_unpaid >= 3 then
      delete from public.leases where character_id = v_lease.character_id;
    else
      update public.leases set paid_through = v_today, unpaid_days = v_unpaid
      where character_id = v_lease.character_id;
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- Les salaires tombent avant les loyers.
create function private.run_midnight(p_now timestamptz default now())
returns void
language sql
set search_path = ''
as $$
  select private.pay_daily_salaries(p_now);
  select private.collect_rents(p_now);
$$;

-- Renvoie null si le personnage n'est pas au joueur connecté (RLS).
create function public.housing_state(p_character_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'current', (select l.housing_key from public.leases l where l.character_id = c.id),
    'unpaid_days', (select l.unpaid_days from public.leases l where l.character_id = c.id),
    'debt_cents', (select coalesce(sum(r.amount_cents), 0) from public.rent_arrears r
                   where r.character_id = c.id and r.paid_at is null),
    'rest_available_at', (select r.available_at from public.home_rests r
                          where r.character_id = c.id and r.available_at > now()),
    'homes', (select jsonb_agg(jsonb_build_object(
                'key', h.key, 'daily_rent_cents', h.daily_rent_cents,
                'rest_cooldown_minutes', h.rest_cooldown_minutes,
                'effects', (select jsonb_object_agg(e.need_key, e.delta)
                            from public.housing_effects e where e.housing_key = h.key))
              order by h.sort_order) from public.housing_types h))
  from public.characters c
  where c.id = p_character_id and c.account_id = (select auth.uid())
$$;

revoke all on public.housing_types, public.housing_effects, public.leases, public.home_rests,
  public.rent_arrears from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.move_in(uuid, text, bigint), public.move_out(uuid),
  public.pay_rent_debt(uuid), public.rest_at_home(uuid), public.housing_state(uuid)
  from public, anon, authenticated;
grant select on public.housing_types, public.housing_effects, public.leases, public.home_rests,
  public.rent_arrears to authenticated;
grant execute on function public.move_in(uuid, text, bigint), public.move_out(uuid),
  public.pay_rent_debt(uuid), public.rest_at_home(uuid), public.housing_state(uuid)
  to authenticated;

create policy "Lire les logements" on public.housing_types for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les effets des logements" on public.housing_effects for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire son bail" on public.leases for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = leases.character_id and c.account_id = (select auth.uid())));
create policy "Lire son repos" on public.home_rests for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = home_rests.character_id and c.account_id = (select auth.uid())));
create policy "Lire ses impayés" on public.rent_arrears for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = rent_arrears.character_id and c.account_id = (select auth.uid())));

-- Remplace la tâche des salaires par la tâche de minuit complète (même nom).
do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform cron.schedule('micropolia-salaires', '0 * * * *', 'select private.run_midnight()');
  end if;
end;
$$;
