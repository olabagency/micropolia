import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, ErrorMessage } from '../components/ui';
import { useOnlinePlayers } from '../features/place/queries';
import { sexStyle } from '../features/place/sex';

/** Place publique : les joueurs connectés, une ligne chacun. Pas de chat. */
export function PlacePage() {
  const { t } = useTranslation();
  const players = useOnlinePlayers();

  return (
    <div className="grid max-w-3xl gap-5">
      <header>
        <h1 className="text-3xl">{t('place.title')}</h1>
        <p className="mt-1 text-muted">{t('place.intro')}</p>
      </header>
      {players.isError && <ErrorMessage>{t('place.loadError')}</ErrorMessage>}
      {players.isPending && (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      )}
      {players.data && (
        <p role="status" className="font-semibold">
          {t('place.count', { count: players.data.length })}
        </p>
      )}
      {players.data?.length === 0 && (
        <Card>
          <p>{t('place.empty')}</p>
        </Card>
      )}
      <ul className="grid gap-2">
        {players.data?.map((player) => {
          const style = sexStyle(player.sex);
          const name = `${player.first_name} ${player.last_name}`;
          return (
            <li
              key={player.character_id}
              className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control border-l-8 px-4 py-2 ${style.row}`}
            >
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
                {t(style.label)}
              </span>
              <Link
                to={`/profil/${player.character_id}`}
                className="min-h-11 min-w-0 flex-1 content-center font-semibold break-words underline"
              >
                {name}
                {player.is_mine && ` (${t('place.you')})`}
              </Link>
              {player.job_key ? (
                <Link
                  to={`/metier/${player.character_id}`}
                  className="inline-flex min-h-11 items-center font-semibold underline"
                  aria-label={`${t(`work.jobs.${player.job_key}.name` as 'work.jobs.clerk.name')} : ${name}`}
                >
                  {t(`work.jobs.${player.job_key}.name` as 'work.jobs.clerk.name')}
                </Link>
              ) : (
                <span>{t('place.noJob')}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
