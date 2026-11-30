import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../components/ui';
import { AvatarImage } from '../features/character/AvatarImage';
import { parseAvatar } from '../features/character/avatar';
import { EconomyPage } from '../features/economy/EconomyPage';
import { useEconomyCommand, useSentRequests, useServices } from '../features/economy/queries';
import { economyErrorKey, formatMoney, type EconomyState } from '../features/economy/state';
import { minutesLeft } from '../features/needs/state';
import { PlayerActions } from '../features/moderation/PlayerActions';
import { useEffectsText } from '../features/needs/useEffectsText';
import { Link } from 'react-router';
import { useNow } from '../lib/useNow';

type RequestStatus = 'pending' | 'accepted' | 'refused' | 'cancelled' | 'expired';

export function ServicesPage() {
  const { t } = useTranslation();
  return (
    <EconomyPage title={t('services.title')}>
      {(characterId, state) => <Services characterId={characterId} state={state} />}
    </EconomyPage>
  );
}

function Services({ characterId, state }: { characterId: string; state: EconomyState }) {
  const { t } = useTranslation();
  const effects = useEffectsText();
  const services = useServices(characterId);
  const command = useEconomyCommand(characterId);
  const sent = useSentRequests(characterId);
  const now = Math.max(useNow(), services.dataUpdatedAt);

  if (!services.data) {
    return services.isError ? (
      <ErrorMessage>{t('services.loadError')}</ErrorMessage>
    ) : (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }

  return (
    <>
      <p className="text-muted">{t('services.intro')}</p>
      {command.error && <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>}
      {services.data.length === 0 && (
        <Card>
          <p>{t('services.empty')}</p>
        </Card>
      )}
      {sent.data && sent.data.length > 0 && (
        <Card>
          <h2 className="text-xl">{t('services.sent')}</h2>
          <ul className="mt-3 grid gap-2">
            {sent.data.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words">
                  {request.provider_name} · {formatMoney(request.price_cents)} ·{' '}
                  <span className="font-semibold">
                    {t(`services.status.${request.status as RequestStatus}`)}
                  </span>
                </span>
                {request.status === 'pending' && (
                  <button
                    type="button"
                    className="min-h-11 text-sm font-semibold text-link underline"
                    disabled={command.isPending}
                    onClick={() => command.mutate({ type: 'cancel_request', request: request.id })}
                  >
                    {t('services.cancel')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {services.data.map((service) => {
          const name = `${service.first_name} ${service.last_name}`;
          const offer = t(`services.offers.${service.job_key}`);
          const wait = service.next_purchase_at ? minutesLeft(service.next_purchase_at, now) : 0;
          const poor = state.balance_cents < service.price_cents;
          const pending = sent.data?.some(
            (request) => request.status === 'pending' && request.job_key === service.job_key,
          );
          const label = wait
            ? t('needs.cooldown', { minutes: wait })
            : t(pending ? 'services.pending' : poor ? 'shop.tooExpensive' : 'services.ask');
          return (
            <li key={service.provider_id}>
              <Card>
                <div className="grid gap-3">
                  <div className="flex items-center gap-3">
                    <AvatarImage
                      avatar={parseAvatar(service.avatar)}
                      view="face"
                      className="size-16 shrink-0 rounded-full"
                    />
                    <div className="min-w-0">
                      <h2 className="text-lg break-words">{offer}</h2>
                      <p className="text-sm break-words text-muted">
                        {name} · {t(`work.jobs.${service.job_key}.name`)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm">{effects(service.effects)}</p>
                  <p className="font-semibold text-economie-text">
                    {formatMoney(service.price_cents)}
                  </p>
                  <Button
                    aria-label={`${label} : ${offer}, ${name}`}
                    disabled={command.isPending || poor || pending || wait > 0}
                    onClick={() =>
                      command.mutate({
                        type: 'request_service',
                        provider: service.provider_id,
                        job: service.job_key,
                        price: service.price_cents,
                      })
                    }
                  >
                    {label}
                  </Button>
                  <Link
                    to={`/profil/${service.provider_id}`}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-link underline"
                    aria-label={`${t('profile.see')} : ${name}`}
                  >
                    {t('profile.see')}
                  </Link>
                  <PlayerActions characterId={service.provider_id} name={name} />
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
