-- P1 — Un service se demande, puis le vendeur accepte ou refuse.
-- L'argent ne change de main qu'à l'acceptation. Remplace l'achat immédiat.

create table public.service_requests (
  id bigint generated always as identity primary key,
  job_key text not null references public.jobs (key),
  provider_id uuid not null references public.characters (id) on delete restrict,
  buyer_id uuid not null references public.characters (id) on delete restrict,
  price_cents bigint not null check (price_cents > 0),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'refused', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  answered_at timestamptz,
  check (provider_id <> buyer_id)
);
alter table public.service_requests enable row level security;
-- Une seule demande en attente par client et par type de service.
create unique index service_requests_pending_idx
  on public.service_requests (buyer_id, job_key) where status = 'pending';
create index service_requests_provider_idx on public.service_requests (provider_id, status);
create index service_requests_job_idx on public.service_requests (job_key);

drop function public.buy_service(uuid, uuid, text, bigint);

create function public.request_service(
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
  if (select coalesce(sum(e.amount_cents), 0) from public.ledger_entries e
      join public.ledger_accounts a on a.id = e.account_id
      where a.party_id = p_buyer_id) < v_job.service_price_cents then
    raise exception 'not_enough_money';
  end if;

  update public.service_requests set status = 'expired'
  where buyer_id = p_buyer_id and status = 'pending' and expires_at <= now();
  begin
    insert into public.service_requests (job_key, provider_id, buyer_id, price_cents)
    values (v_job.key, p_provider_id, p_buyer_id, v_job.service_price_cents);
  exception when unique_violation then
    raise exception 'request_already_pending';
  end;
end;
$$;

create function public.cancel_service_request(p_buyer_id uuid, p_request_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.lock_own_character(p_buyer_id);
  update public.service_requests set status = 'cancelled', answered_at = now()
  where id = p_request_id and buyer_id = p_buyer_id and status = 'pending';
  if not found then
    raise exception 'request_closed';
  end if;
end;
$$;

create function public.answer_service_request(
  p_provider_id uuid,
  p_request_id bigint,
  p_accept boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.service_requests;
  v_job public.jobs;
  v_buyer uuid;
begin
  select r.buyer_id into v_buyer from public.service_requests r
  where r.id = p_request_id and r.provider_id = p_provider_id;
  -- Verrous pris dans le même ordre par tous, pour éviter les blocages croisés.
  perform 1 from public.characters c
  where c.id in (p_provider_id, v_buyer) order by c.id for update;
  perform private.lock_own_character(p_provider_id);

  select * into v_request from public.service_requests r
  where r.id = p_request_id and r.provider_id = p_provider_id
    and r.status = 'pending' and r.expires_at > now()
  for update;
  if not found or p_accept is null then
    raise exception 'request_closed';
  end if;

  if p_accept then
    select j.* into v_job from public.character_work w join public.jobs j on j.key = w.job_key
    where w.character_id = p_provider_id and w.job_key = v_request.job_key;
    if not found or not exists (select 1 from public.characters c
                                where c.id = v_request.buyer_id and c.status = 'active') then
      raise exception 'request_closed';
    end if;
    if private.current_need(p_provider_id, 'energy') < v_job.min_energy then
      raise exception 'need_too_low';
    end if;
    begin
      perform private.transfer(
        'service',
        (select a.id from public.ledger_accounts a where a.party_id = v_request.buyer_id),
        (select a.id from public.ledger_accounts a where a.party_id = p_provider_id),
        v_request.price_cents);
    exception when raise_exception then
      raise exception 'client_cannot_pay';
    end;
    perform private.change_needs(v_request.buyer_id,
      (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
       where e.job_key = v_job.key and e.target = 'buyer'));
    perform private.change_needs(p_provider_id,
      (select jsonb_object_agg(e.need_key, e.delta) from public.job_effects e
       where e.job_key = v_job.key and e.target = 'provider'));
    insert into public.service_sales (job_key, provider_id, buyer_id, price_cents)
    values (v_job.key, p_provider_id, v_request.buyer_id, v_request.price_cents);
  end if;

  update public.service_requests
  set status = case when p_accept then 'accepted' else 'refused' end, answered_at = now()
  where id = p_request_id;
end;
$$;

-- Demandes reçues, en attente, pour le métier actuel.
create function public.incoming_requests(p_provider_id uuid)
returns table (id bigint, buyer_name text, job_key text, price_cents bigint, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, b.first_name || ' ' || b.last_name, r.job_key, r.price_cents, r.expires_at
  from public.service_requests r
  join public.characters p on p.id = r.provider_id and p.account_id = auth.uid()
  join public.character_work w on w.character_id = p.id and w.job_key = r.job_key
  join public.characters b on b.id = r.buyer_id and b.status = 'active'
  where r.provider_id = p_provider_id and r.status = 'pending' and r.expires_at > now()
  order by r.created_at, r.id
$$;

-- Les dernières demandes envoyées, avec leur réponse.
create function public.my_service_requests(p_buyer_id uuid)
returns table (id bigint, provider_id uuid, provider_name text, job_key text,
               price_cents bigint, status text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.provider_id, p.first_name || ' ' || p.last_name, r.job_key, r.price_cents,
         case when r.status = 'pending' and r.expires_at <= now() then 'expired' else r.status end
  from public.service_requests r
  join public.characters b on b.id = r.buyer_id and b.account_id = auth.uid()
  join public.characters p on p.id = r.provider_id
  where r.buyer_id = p_buyer_id
  order by r.created_at desc, r.id desc
  limit 10
$$;

revoke all on public.service_requests from anon, authenticated;
revoke execute on function public.request_service(uuid, uuid, text, bigint),
  public.cancel_service_request(uuid, bigint),
  public.answer_service_request(uuid, bigint, boolean),
  public.incoming_requests(uuid), public.my_service_requests(uuid)
  from public, anon, authenticated;
grant select on public.service_requests to authenticated;
grant execute on function public.request_service(uuid, uuid, text, bigint),
  public.cancel_service_request(uuid, bigint),
  public.answer_service_request(uuid, bigint, boolean),
  public.incoming_requests(uuid), public.my_service_requests(uuid)
  to authenticated;

create policy "Lire ses demandes" on public.service_requests for select to authenticated
  using (exists (select 1 from public.characters c
                 where c.id in (service_requests.provider_id, service_requests.buyer_id)
                   and c.account_id = (select auth.uid())));
