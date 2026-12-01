import { CalendarDays, ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Collapse } from '../components/motion/Collapse';
import { StaggerItem, StaggerList } from '../components/motion/Stagger';
import { Card, ErrorMessage } from '../components/ui';
import { isLevel } from '../features/citizenship/state';
import { InteractionBar } from '../features/interactions/InteractionBar';
import { useMyCharacters } from '../features/character/queries';
import { PlayerActions } from '../features/moderation/PlayerActions';
import { useOnlinePlayers } from '../features/place/queries';
import { sexStyle } from '../features/place/sex';
import { cityDayParts, formatSeen } from '../lib/cityDate';
import { useNow } from '../lib/useNow';

type Player = NonNullable<ReturnType<typeof useOnlinePlayers>['data']>[number];
const SORTS = ['nameUp', 'nameDown', 'recent', 'ageUp', 'ageDown'] as const;
type Sort = (typeof SORTS)[number];

const compare: Record<Sort, (a: Player, b: Player) => number> = {
  nameUp: (a, b) =>
    `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`, 'fr'),
  nameDown: (a, b) => compare.nameUp(b, a),
  recent: (a, b) => Date.parse(b.seen_at) - Date.parse(a.seen_at),
  ageUp: (a, b) => a.age - b.age,
  ageDown: (a, b) => b.age - a.age,
};

/** Place publique : titre, agenda de la cité, puis les citoyens connectés. Pas de chat. */
export function PlacePage() {
  const { t } = useTranslation();
  const players = useOnlinePlayers();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('nameUp');
  const now = useNow();

  const shown = useMemo(() => {
    const words = search.trim().toLocaleLowerCase('fr');
    return (players.data ?? [])
      .filter((p) => `${p.first_name} ${p.last_name}`.toLocaleLowerCase('fr').includes(words))
      .sort(compare[sort]);
  }, [players.data, search, sort]);

  const today = cityDayParts(new Date(now));

  return (
    <div className="grid max-w-4xl gap-6">
      <h1 className="rounded-card bg-brand px-6 py-4 text-center text-3xl text-white shadow-card">
        {t('place.title')}
      </h1>

      <Card>
        <section aria-labelledby="agenda-title" className="mx-auto grid max-w-md gap-2 text-center">
          <p
            id="agenda-title"
            className="inline-flex items-center justify-center gap-2 text-sm font-semibold tracking-wide text-muted uppercase"
          >
            <CalendarDays aria-hidden size={16} />
            {t('place.agenda')}
          </p>
          <p className="font-title text-6xl font-extrabold text-link">{today.day}</p>
          <p className="text-2xl font-semibold capitalize">
            {today.month} {today.year}
          </p>
          <p className="rounded-control bg-page px-4 py-3 text-muted">{t('place.noEvent')}</p>
        </section>
      </Card>

      <section aria-labelledby="online-title">
        <h2
          id="online-title"
          className="inline-block rounded-t-card bg-vie-tint px-5 py-2 text-lg text-vie-text"
        >
          {t('place.online')}
        </h2>
        <div className="grid gap-4 rounded-card rounded-tl-none bg-card p-4 shadow-card sm:p-6">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <label className="relative block">
              <span className="sr-only">{t('place.search')}</span>
              <Search aria-hidden size={18} className="absolute top-3.5 left-3 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('place.search')}
                className="min-h-11 w-full rounded-control border border-field-line bg-field pr-4 pl-10 text-base text-ink"
              />
            </label>
            <label className="flex items-center gap-2 font-semibold">
              {t('place.sortBy')}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                className="min-h-11 rounded-control border border-field-line bg-field px-3 text-base text-ink"
              >
                {SORTS.map((key) => (
                  <option key={key} value={key}>
                    {t(`place.sorts.${key}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {players.isError && <ErrorMessage>{t('place.loadError')}</ErrorMessage>}
          {players.isPending && (
            <p role="status" className="text-muted">
              {t('common.loading')}
            </p>
          )}
          {players.data && (
            <p role="status" className="text-sm font-semibold text-muted">
              {t('place.count', { count: shown.length })}
            </p>
          )}
          {players.data && shown.length === 0 && <p>{t('place.empty')}</p>}

          <StaggerList>
            {shown.map((player) => (
              <PlayerRow key={player.character_id} player={player} />
            ))}
          </StaggerList>
        </div>
      </section>
    </div>
  );
}

function PlayerRow({ player }: { player: Player }) {
  const { t } = useTranslation();
  const myId = useMyCharacters().data?.[0]?.id;
  const [open, setOpen] = useState(false);
  const style = sexStyle(player.sex);
  const name = `${player.first_name} ${player.last_name}`;
  const job = player.job_key
    ? t(`work.jobs.${player.job_key}.name` as 'work.jobs.clerk.name')
    : null;
  const color = player.sex === 'female' ? 'text-femme-text' : 'text-homme-text';

  return (
    <StaggerItem className="grid gap-2 border-b border-dotted border-field-line py-4 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <Link
            to={`/profil/${player.character_id}`}
            className={`text-xl font-bold break-words underline ${color}`}
          >
            {name}
            {player.is_mine && ` (${t('place.you')})`}
          </Link>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
            {t(style.label)}
          </span>
        </div>
        <p className="text-center">
          {t('profile.age', { count: player.age })},{' '}
          {player.job_key && job ? (
            <Link to={`/metier/${player.character_id}`} className="font-semibold underline">
              {job}
            </Link>
          ) : (
            t('place.noJob')
          )}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${t('place.actions')} : ${name}`}
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-brand px-4 font-semibold text-white shadow-card"
        >
          {t('place.actions')}
          <ChevronDown aria-hidden size={16} />
        </button>
      </div>
      <p className="flex flex-wrap gap-x-6 text-sm text-muted">
        <span>{t('place.lastSeen', { when: formatSeen(new Date(player.seen_at)) })}</span>
        {isLevel(player.rank_key) && (
          <span>{t('place.rank', { rank: t(`citizenship.levels.${player.rank_key}`) })}</span>
        )}
      </p>
      <Collapse open={open}>
        <div className="grid gap-2 rounded-control bg-page p-3">
          <div className="flex flex-wrap gap-x-5">
            <Link
              to={`/profil/${player.character_id}`}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-link underline"
            >
              {t('profile.see')}
            </Link>
            {player.job_key && (
              <Link
                to={`/metier/${player.character_id}`}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-link underline"
              >
                {t('place.jobPage')}
              </Link>
            )}
          </div>
          {!player.is_mine && myId && (
            <InteractionBar myCharacterId={myId} otherId={player.character_id} />
          )}
          {!player.is_mine && <PlayerActions characterId={player.character_id} name={name} />}
        </div>
      </Collapse>
    </StaggerItem>
  );
}
