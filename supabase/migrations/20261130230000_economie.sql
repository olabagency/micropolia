-- P1 — Argent en partie double, métiers, services entre citoyens et boutique PNJ.
-- Un métier rapporte un salaire chaque jour à minuit (heure de Paris) et permet
-- de vendre un service aux autres citoyens.
-- Les montants sont des centimes entiers. Seules les fonctions serveur écrivent.

-- 1. Grand livre ---------------------------------------------------------------
create table public.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('party', 'issuance', 'sink')),
  party_id uuid unique references public.parties (id) on delete restrict,
  check ((kind = 'party') = (party_id is not null))
);
alter table public.ledger_accounts enable row level security;
create unique index ledger_accounts_system_idx on public.ledger_accounts (kind) where party_id is null;
comment on table public.ledger_accounts is 'Comptes d''argent. issuance crée la monnaie, sink la retire.';
insert into public.ledger_accounts (kind) values ('issuance'), ('sink');

create table public.ledger_transactions (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('starting_grant', 'salary', 'purchase', 'service')),
  created_at timestamptz not null default now()
);
alter table public.ledger_transactions enable row level security;

create table public.ledger_entries (
  transaction_id bigint not null references public.ledger_transactions (id) on delete restrict,
  account_id uuid not null references public.ledger_accounts (id) on delete restrict,
  amount_cents bigint not null check (amount_cents <> 0),
  primary key (transaction_id, account_id)
);
alter table public.ledger_entries enable row level security;
create index ledger_entries_account_id_idx on public.ledger_entries (account_id);
comment on table public.ledger_entries is 'Écritures en ajout seul. La somme d''une transaction vaut zéro.';

create function private.check_balanced_transaction()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select sum(e.amount_cents) from public.ledger_entries e
      where e.transaction_id = new.transaction_id) <> 0 then
    raise exception 'unbalanced_transaction';
  end if;
  return null;
end;
$$;
create constraint trigger ledger_entries_balanced
  after insert on public.ledger_entries
  deferrable initially deferred
  for each row execute function private.check_balanced_transaction();

-- L'appelant doit déjà tenir le verrou du personnage qui paie.
create function private.transfer(p_kind text, p_from uuid, p_to uuid, p_amount bigint)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_tx bigint;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;
  if (select a.kind from public.ledger_accounts a where a.id = p_from) = 'party'
     and coalesce((select sum(e.amount_cents) from public.ledger_entries e
                   where e.account_id = p_from), 0) < p_amount then
    raise exception 'not_enough_money';
  end if;
  insert into public.ledger_transactions (kind) values (p_kind) returning id into v_tx;
  insert into public.ledger_entries (transaction_id, account_id, amount_cents)
  values (v_tx, p_from, -p_amount), (v_tx, p_to, p_amount);
end;
$$;

insert into public.game_config (key, version, value, description)
values ('economy.starting_money_cents', 1, '5000', 'Somme remise à un nouveau personnage, en centimes.');

create function private.open_wallet(p_character_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_wallet uuid;
begin
  insert into public.ledger_accounts (kind, party_id) values ('party', p_character_id)
  returning id into v_wallet;
  perform private.transfer(
    'starting_grant',
    (select a.id from public.ledger_accounts a where a.kind = 'issuance'),
    v_wallet,
    (select (c.value #>> '{}')::bigint from public.game_config c
     where c.key = 'economy.starting_money_cents' order by c.version desc limit 1));
end;
$$;

create function private.give_starting_money()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.open_wallet(new.id);
  return new;
end;
$$;
create trigger after_character_insert_wallet
  after insert on public.characters
  for each row execute function private.give_starting_money();

-- Personnages créés avant cette migration.
select private.open_wallet(c.id) from public.characters c where c.status = 'active';

-- 2. Métiers et services ----------------------------------------------------------
create table public.jobs (
  key text primary key,
  sort_order integer not null,
  daily_salary_cents bigint not null check (daily_salary_cents > 0),
  service_price_cents bigint not null check (service_price_cents > 0),
  min_energy numeric not null check (min_energy between 0 and 100),
  offer_hours integer not null check (offer_hours > 0),
  buyer_cooldown_minutes integer not null check (buyer_cooldown_minutes > 0)
);
alter table public.jobs enable row level security;
comment on column public.jobs.offer_hours is 'Durée pendant laquelle un service reste proposé.';
comment on column public.jobs.buyer_cooldown_minutes is 'Délai avant qu''un client rachète ce type de service.';

-- target : le client reçoit le service, le vendeur s'y use.
create table public.job_effects (
  job_key text not null references public.jobs (key) on delete cascade,
  target text not null check (target in ('buyer', 'provider')),
  need_key text not null references public.need_types (key),
  delta numeric not null check (delta <> 0 and delta between -100 and 100),
  primary key (job_key, target, need_key)
);
alter table public.job_effects enable row level security;

insert into public.jobs (key, sort_order, daily_salary_cents, service_price_cents, min_energy,
                         offer_hours, buyer_cooldown_minutes) values
  ('courier', 1, 2200, 800, 30, 8, 120),
  ('clerk', 2, 2000, 500, 15, 8, 60),
  ('gardener', 3, 1800, 600, 20, 8, 120);
insert into public.job_effects (job_key, target, need_key, delta) values
  ('courier', 'buyer', 'satiety', 60), ('courier', 'buyer', 'morale', 10),
  ('courier', 'provider', 'energy', -12), ('courier', 'provider', 'hygiene', -5),
  ('clerk', 'buyer', 'satiety', 30), ('clerk', 'buyer', 'energy', 10),
  ('clerk', 'provider', 'energy', -6),
  ('gardener', 'buyer', 'satiety', 35), ('gardener', 'buyer', 'morale', 15),
  ('gardener', 'provider', 'energy', -8), ('gardener', 'provider', 'hygiene', -8);

create table public.character_work (
  character_id uuid primary key references public.characters (id) on delete cascade,
  job_key text not null references public.jobs (key),
  changed_at timestamptz not null default now(),
  available_until timestamptz,
  salary_paid_through date not null
);
alter table public.character_work enable row level security;
create index character_work_job_key_idx on public.character_work (job_key);
comment on column public.character_work.salary_paid_through is 'Dernier jour (Paris) dont le minuit a été payé ou précède l''embauche.';

create table public.service_sales (
  id bigint generated always as identity primary key,
  job_key text not null references public.jobs (key),
  provider_id uuid not null references public.characters (id) on delete restrict,
  buyer_id uuid not null references public.characters (id) on delete restrict,
  price_cents bigint not null check (price_cents > 0),
  sold_at timestamptz not null default now(),
  check (provider_id <> buyer_id)
);
alter table public.service_sales enable row level security;
create index service_sales_provider_idx on public.service_sales (provider_id, sold_at desc);
create index service_sales_buyer_idx on public.service_sales (buyer_id, job_key, sold_at desc);

-- 3. Boutique ----------------------------------------------------------------------
create table public.items (
  key text primary key,
  sort_order integer not null,
  price_cents bigint not null check (price_cents > 0),
  max_owned integer not null check (max_owned > 0),
  on_sale boolean not null default true
);
alter table public.items enable row level security;

create table public.item_effects (
  item_key text not null references public.items (key) on delete cascade,
  need_key text not null references public.need_types (key),
  delta numeric not null check (delta <> 0 and delta between -100 and 100),
  primary key (item_key, need_key)
);
alter table public.item_effects enable row level security;

insert into public.items (key, sort_order, price_cents, max_owned) values
  ('bread', 1, 400, 20),
  ('meal', 2, 900, 20),
  ('coffee', 3, 300, 20),
  ('novel', 4, 1200, 5);
insert into public.item_effects (item_key, need_key, delta) values
  ('bread', 'satiety', 25),
  ('meal', 'satiety', 55), ('meal', 'morale', 5),
  ('coffee', 'energy', 12),
  ('novel', 'morale', 25);

create table public.inventories (
  character_id uuid not null references public.characters (id) on delete cascade,
  item_key text not null references public.items (key),
  quantity integer not null check (quantity >= 0),
  primary key (character_id, item_key)
);
alter table public.inventories enable row level security;
create index inventories_item_key_idx on public.inventories (item_key);

-- Manger passe désormais par la boutique.
delete from public.need_actions where key = 'snack';

-- 4. Actions serveur ----------------------------------------------------------------
-- Vérifie que le personnage est au joueur connecté et le verrouille.
create function private.lock_own_character(p_character_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform 1 from public.characters c
  where c.id = p_character_id and c.account_id = auth.uid() and c.status = 'active'
  for update;
  if not found then
    raise exception 'character_not_found';
  end if;
end;
$$;

create function private.change_needs(p_character_id uuid, p_effects jsonb)
returns void
language sql
set search_path = ''
as $$
  update public.character_needs n
  set value = least(100, greatest(0,
        public.need_value(n.value, n.updated_at, t.decay_per_hour) + e.value::numeric)),
      updated_at = now()
  from jsonb_each_text(p_effects) e, public.need_types t
  where n.character_id = p_character_id and n.need_key = e.key and t.key = n.need_key
$$;

create function private.current_need(p_character_id uuid, p_need_key text)
returns numeric
language sql
stable
set search_path = ''
as $$
  select public.need_value(n.value, n.updated_at, t.decay_per_hour)
  from public.character_needs n join public.need_types t on t.key = n.need_key
  where n.character_id = p_character_id and n.need_key = p_need_key
$$;

create function public.take_job(p_character_id uuid, p_job_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.character_work;
begin
  perform private.lock_own_character(p_character_id);
  if not exists (select 1 from public.jobs j where j.key = p_job_key) then
    raise exception 'unknown_job';
  end if;
  select * into v_work from public.character_work w where w.character_id = p_character_id;
  if found then
    if v_work.job_key = p_job_key then
      return;
    end if;
    -- Évite de changer juste avant minuit, puis de revenir, à volonté.
    if v_work.changed_at > now() - interval '24 hours' then
      raise exception 'job_change_too_soon';
    end if;
  end if;
  insert into public.character_work (character_id, job_key, salary_paid_through)
  values (p_character_id, p_job_key, (now() at time zone 'Europe/Paris')::date)
  on conflict (character_id) do update
  set job_key = excluded.job_key, changed_at = now(), available_until = null;
end;
$$;

create function public.set_service_open(p_character_id uuid, p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.jobs;
begin
  perform private.lock_own_character(p_character_id);
  select j.* into v_job from public.character_work w join public.jobs j on j.key = w.job_key
  where w.character_id = p_character_id;
  if not found then
    raise exception 'no_job';
  end if;
  if p_open and private.current_need(p_character_id, 'energy') < v_job.min_energy then
    raise exception 'need_too_low';
  end if;
  update public.character_work
  set available_until = case when p_open then now() + make_interval(hours => v_job.offer_hours) end
  where character_id = p_character_id;
end;
$$;

create function public.buy_service(
  p_buyer_id uuid,
  p_provider_id uuid,
  p_expected_job text,
  p_expected_price bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_job public.jobs;
begin
  -- Verrous pris dans le même ordre par tous, pour éviter les blocages croisés.
  perform 1 from public.characters c
  where c.id in (p_buyer_id, p_provider_id) order by c.id for update;
  perform private.lock_own_character(p_buyer_id);

  select j.* into v_job
  from public.character_work w
  join public.jobs j on j.key = w.job_key
  join public.characters c on c.id = w.character_id
  where w.character_id = p_provider_id and w.available_until > now() and c.status = 'active'
    -- Jamais entre personnages d'un même compte.
    and c.account_id is distinct from auth.uid();
  if not found or v_job.key is distinct from p_expected_job
     or private.current_need(p_provider_id, 'energy') < v_job.min_energy then
    raise exception 'service_unavailable';
  end if;
  if v_job.service_price_cents is distinct from p_expected_price then
    raise exception 'price_changed';
  end if;
  if exists (select 1 from public.service_sales s
             where s.buyer_id = p_buyer_id and s.job_key = v_job.key
               and s.sold_at > now() - make_interval(mins => v_job.buyer_cooldown_minutes)) then
    raise exception 'service_cooling_down';
  end if;
  if not exists (select 1 from public.job_effects e
                 where e.job_key = v_job.key and e.target = 'buyer' and e.delta > 0
                   and private.current_need(p_buyer_id, e.need_key) < 99) then
    raise exception 'nothing_to_gain';
  end if;

  perform private.transfer(
    'service',
    (select a.id from public.ledger_accounts a where a.party_id = p_buyer_id),
    (select a.id from public.ledger_accounts a where a.party_id = p_provider_id),
    v_job.service_price_cents);
  perform private.change_needs(p_buyer_id,
    (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
     where e.job_key = v_job.key and e.target = 'buyer'));
  perform private.change_needs(p_provider_id,
    (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
     where e.job_key = v_job.key and e.target = 'provider'));
  insert into public.service_sales (job_key, provider_id, buyer_id, price_cents)
  values (v_job.key, p_provider_id, p_buyer_id, v_job.service_price_cents);
end;
$$;

-- Services proposés par les autres. N'expose que ce qui est affiché au client.
create function public.available_services(p_buyer_id uuid)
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
    and exists (select 1 from public.characters mine
                where mine.id = p_buyer_id and mine.account_id = auth.uid())
  order by j.sort_order, w.available_until desc, c.id
  limit 50
$$;

-- Les dernières ventes du personnage, avec le nom du client.
create function public.my_sales(p_character_id uuid)
returns table (buyer_name text, job_key text, price_cents bigint, sold_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.first_name || ' ' || b.last_name, s.job_key, s.price_cents, s.sold_at
  from public.service_sales s
  join public.characters p on p.id = s.provider_id and p.account_id = auth.uid()
  join public.characters b on b.id = s.buyer_id
  where s.provider_id = p_character_id
  order by s.sold_at desc, s.id desc
  limit 10
$$;

-- Salaire de chaque minuit (Paris) non encore payé. Relancer ne paie jamais deux fois.
-- Après une panne, rattrape au plus 7 jours.
create function private.pay_daily_salaries(p_now timestamptz default now())
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Europe/Paris')::date;
  v_row record;
  v_count integer := 0;
begin
  for v_row in
    select w.character_id, w.salary_paid_through, j.daily_salary_cents
    from public.character_work w
    join public.jobs j on j.key = w.job_key
    join public.characters c on c.id = w.character_id and c.status = 'active'
    where w.salary_paid_through < v_today
    order by w.character_id
    for update of w skip locked
  loop
    perform private.transfer(
      'salary',
      (select a.id from public.ledger_accounts a where a.kind = 'issuance'),
      (select a.id from public.ledger_accounts a where a.party_id = v_row.character_id),
      v_row.daily_salary_cents * least(7, v_today - v_row.salary_paid_through));
    update public.character_work set salary_paid_through = v_today
    where character_id = v_row.character_id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- p_expected_price évite de payer un prix différent de celui affiché.
create function public.buy_item(p_character_id uuid, p_item_key text, p_expected_price bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.items;
begin
  perform private.lock_own_character(p_character_id);
  select * into v_item from public.items i where i.key = p_item_key and i.on_sale;
  if not found then
    raise exception 'unknown_item';
  end if;
  if v_item.price_cents is distinct from p_expected_price then
    raise exception 'price_changed';
  end if;
  if coalesce((select v.quantity from public.inventories v
               where v.character_id = p_character_id and v.item_key = p_item_key), 0)
     >= v_item.max_owned then
    raise exception 'bag_full';
  end if;
  perform private.transfer(
    'purchase',
    (select a.id from public.ledger_accounts a where a.party_id = p_character_id),
    (select a.id from public.ledger_accounts a where a.kind = 'sink'),
    v_item.price_cents);
  insert into public.inventories (character_id, item_key, quantity)
  values (p_character_id, p_item_key, 1)
  on conflict (character_id, item_key)
  do update set quantity = public.inventories.quantity + 1;
end;
$$;

create function public.use_item(p_character_id uuid, p_item_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_character_id);
  if not exists (select 1 from public.inventories v
                 where v.character_id = p_character_id and v.item_key = p_item_key
                   and v.quantity > 0) then
    raise exception 'item_not_owned';
  end if;
  if not exists (select 1 from public.item_effects e
                 join public.character_needs n
                   on n.character_id = p_character_id and n.need_key = e.need_key
                 join public.need_types t on t.key = n.need_key
                 where e.item_key = p_item_key and e.delta > 0
                   and public.need_value(n.value, n.updated_at, t.decay_per_hour) < 99) then
    raise exception 'nothing_to_gain';
  end if;
  perform private.change_needs(p_character_id,
    (select jsonb_object_agg(e.need_key, e.delta) from public.item_effects e
     where e.item_key = p_item_key));
  update public.inventories set quantity = quantity - 1
  where character_id = p_character_id and item_key = p_item_key;
end;
$$;

-- Renvoie null si le personnage n'est pas au joueur connecté (RLS).
create function public.economy_state(p_character_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'balance_cents', (select coalesce(sum(e.amount_cents), 0) from public.ledger_entries e
                      where e.account_id = a.id),
    'work', (select jsonb_build_object('job', w.job_key,
               'available_until', case when w.available_until > now() then w.available_until end,
               'can_change_at', case when w.changed_at > now() - interval '24 hours'
                                     then w.changed_at + interval '24 hours' end)
             from public.character_work w where w.character_id = p_character_id),
    'jobs', (select jsonb_agg(jsonb_build_object(
               'key', j.key, 'daily_salary_cents', j.daily_salary_cents,
               'service_price_cents', j.service_price_cents, 'min_energy', j.min_energy,
               'offer_hours', j.offer_hours,
               'buyer_effects', (select jsonb_object_agg(e.need_key, e.delta)
                 from public.job_effects e where e.job_key = j.key and e.target = 'buyer'),
               'provider_effects', (select jsonb_object_agg(e.need_key, e.delta)
                 from public.job_effects e where e.job_key = j.key and e.target = 'provider'))
             order by j.sort_order) from public.jobs j),
    'items', (select jsonb_agg(jsonb_build_object(
               'key', i.key, 'price_cents', i.price_cents, 'on_sale', i.on_sale,
               'max_owned', i.max_owned,
               'owned', coalesce(v.quantity, 0),
               'effects', (select jsonb_object_agg(e.need_key, e.delta)
                           from public.item_effects e where e.item_key = i.key))
             order by i.sort_order)
             from public.items i
             left join public.inventories v
               on v.item_key = i.key and v.character_id = p_character_id)
  )
  from public.ledger_accounts a
  where a.party_id = p_character_id
$$;

-- 5. Droits et politiques --------------------------------------------------------------
revoke all on public.ledger_accounts, public.ledger_transactions, public.ledger_entries,
  public.jobs, public.job_effects, public.character_work, public.items, public.item_effects,
  public.inventories, public.service_sales from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.take_job(uuid, text), public.set_service_open(uuid, boolean),
  public.buy_service(uuid, uuid, text, bigint), public.available_services(uuid),
  public.my_sales(uuid), public.buy_item(uuid, text, bigint), public.use_item(uuid, text),
  public.economy_state(uuid) from public, anon, authenticated;

grant select on public.ledger_accounts, public.ledger_entries, public.jobs, public.job_effects,
  public.character_work, public.items, public.item_effects, public.inventories,
  public.service_sales to authenticated;
grant execute on function public.take_job(uuid, text), public.set_service_open(uuid, boolean),
  public.buy_service(uuid, uuid, text, bigint), public.available_services(uuid),
  public.my_sales(uuid), public.buy_item(uuid, text, bigint), public.use_item(uuid, text),
  public.economy_state(uuid) to authenticated;

create policy "Lire les métiers" on public.jobs for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les effets des métiers" on public.job_effects for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les objets" on public.items for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));
create policy "Lire les effets des objets" on public.item_effects for select to authenticated
  using (exists (select 1 from public.accounts a where a.id = (select auth.uid())));

create policy "Lire l'emploi de ses personnages" on public.character_work for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = character_id and c.account_id = (select auth.uid())));
create policy "Lire le sac de ses personnages" on public.inventories for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = character_id and c.account_id = (select auth.uid())));
create policy "Lire ses comptes d'argent" on public.ledger_accounts for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id = party_id and c.account_id = (select auth.uid())));
create policy "Lire ses écritures" on public.ledger_entries for select to authenticated
  using (exists (select 1 from public.ledger_accounts a
                 join public.characters c on c.id = a.party_id
                 where a.id = ledger_entries.account_id
                   and c.account_id = (select auth.uid())));

create policy "Lire ses achats et ventes" on public.service_sales for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id in (service_sales.provider_id, service_sales.buyer_id)
                   and c.account_id = (select auth.uid())));

-- 6. Minuit ----------------------------------------------------------------------------
-- Passage chaque heure : seul le premier après minuit à Paris paie, été comme hiver.
-- pg_cron n'existe pas dans PGlite ; la fonction y est appelée directement.
do $$
begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('micropolia-salaires', '0 * * * *',
                          'select private.pay_daily_salaries()');
  end if;
end;
$$;
