-- P1 — Banque : relevé de compte du joueur (les 50 derniers mouvements d'argent).
-- Lecture seule, tirée du grand livre. Le solde après chaque mouvement est calculé ici.

create function public.my_statement(p_character_id uuid)
returns table (
  id bigint,
  kind text,
  amount_cents bigint,
  balance_after_cents bigint,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.kind, s.amount_cents, s.balance_after, s.created_at
  from (
    select t.id, t.kind, e.amount_cents, t.created_at,
           sum(e.amount_cents) over (order by t.id)::bigint as balance_after
    from public.ledger_entries e
    join public.ledger_accounts a on a.id = e.account_id
    join public.ledger_transactions t on t.id = e.transaction_id
    join public.characters c on c.id = a.party_id
    where c.id = p_character_id and c.account_id = (select auth.uid())
  ) s
  order by s.id desc
  limit 50
$$;

revoke execute on function public.my_statement(uuid) from public, anon, authenticated;
grant execute on function public.my_statement(uuid) to authenticated;
