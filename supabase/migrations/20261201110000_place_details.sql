-- P1 — Place publique : la liste donne aussi l'âge et l'heure de dernière connexion.
-- Même règles de visibilité qu'avant (bloqués et masqués absents, une heure de présence).

drop function public.online_players();
create function public.online_players()
returns table (
  character_id uuid,
  first_name text,
  last_name text,
  sex text,
  age integer,
  job_key text,
  seen_at timestamptz,
  is_mine boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.first_name, c.last_name, c.avatar ->> 'body',
         floor(public.game_year(now()) - c.birth_game_year)::integer,
         w.job_key, p.seen_at, c.account_id = auth.uid()
  from public.character_presence p
  join public.characters c on c.id = p.character_id
  left join public.character_work w on w.character_id = c.id
  where p.seen_at > now() - interval '1 hour'
    and c.kind = 'player' and private.can_view(c.id)
    and private.my_character_id() is not null
  order by c.first_name, c.last_name, c.id
  limit 100
$$;

revoke execute on function public.online_players() from public, anon, authenticated;
grant execute on function public.online_players() to authenticated;
