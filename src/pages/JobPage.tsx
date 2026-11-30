import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button, buttonStyles, Card, ErrorMessage } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import { useEconomyCommand } from '../features/economy/queries';
import {
  economyErrorKey,
  formatMoney,
  isKnownService,
  type JobKey,
} from '../features/economy/state';
import { PlayerActions } from '../features/moderation/PlayerActions';
import { useEffectsText } from '../features/needs/useEffectsText';
import { useJobPage } from '../features/place/queries';
import { sexStyle } from '../features/place/sex';

/** Page métier d'un joueur : son métier, son service et sa présentation. */
export function JobPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const page = useJobPage(id);
  const myId = useMyCharacters().data?.[0]?.id;

  if (page.isPending || !myId) {
    return (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }
  if (!page.data) {
    return (
      <Card>
        <p>{t('place.jobNotFound')}</p>
      </Card>
    );
  }
  return <Job myId={myId} data={page.data} />;
}

type Data = NonNullable<ReturnType<typeof useJobPage>['data']>;

function Job({ myId, data }: { myId: string; data: Data }) {
  const { t } = useTranslation();
  const effects = useEffectsText();
  const command = useEconomyCommand(myId);
  const name = `${data.first_name} ${data.last_name}`;
  const style = sexStyle(data.sex);
  const known = isKnownService(data);
  const jobName = t(`work.jobs.${data.job_key}.name` as 'work.jobs.clerk.name');
  const paragraphs = data.presentation.split(/\n{2,}/).filter((part) => part.trim() !== '');

  return (
    <div className="grid max-w-3xl gap-5">
      <header className={`rounded-card border-l-8 p-5 ${style.row}`}>
        <p className="text-sm font-semibold">{t('place.jobOf')}</p>
        <h1 className="text-3xl break-words">{jobName}</h1>
        <p className="mt-1">
          <Link to={`/profil/${data.character_id}`} className="font-semibold underline">
            {name}
          </Link>{' '}
          · {t(style.label)}
        </p>
      </header>
      <Card>
        <div className="grid gap-3">
          <h2 className="text-xl">{t('place.presentation')}</h2>
          {paragraphs.length > 0 ? (
            paragraphs.map((part, index) => (
              <p key={index} className="break-words whitespace-pre-line">
                {part}
              </p>
            ))
          ) : (
            <p className="text-muted">{t('place.noPresentation')}</p>
          )}
        </div>
      </Card>
      <Card>
        <div className="grid gap-3">
          <h2 className="text-xl">{t('place.services')}</h2>
          {known && (
            <>
              <p className="font-semibold">{t(`services.offers.${data.job_key as JobKey}`)}</p>
              <p className="text-sm">{effects(data.effects as Record<string, number>)}</p>
              <p className="font-semibold text-economie-text">{formatMoney(data.price_cents)}</p>
            </>
          )}
          <p role="status" className="text-sm text-muted">
            {t(data.offering ? 'place.offering' : 'place.notOffering')}
          </p>
          {command.error && (
            <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>
          )}
          {command.isSuccess && (
            <p role="status" className="text-sm font-semibold">
              {t('place.requested')}
            </p>
          )}
          {data.is_mine ? (
            <Link to="/travail" className={buttonStyles.secondary}>
              {t('place.editMine')}
            </Link>
          ) : (
            <>
              {known && (
                <Button
                  disabled={command.isPending || !data.offering}
                  onClick={() =>
                    command.mutate({
                      type: 'request_service',
                      provider: data.character_id,
                      job: data.job_key as JobKey,
                      price: data.price_cents,
                    })
                  }
                >
                  {t('services.ask')}
                </Button>
              )}
              <PlayerActions characterId={data.character_id} name={name} />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
