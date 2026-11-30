import { Bike, Sprout, Store, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../components/ui';
import { EconomyPage } from '../features/economy/EconomyPage';
import { useEconomyCommand, useIncomingRequests, useMySales } from '../features/economy/queries';
import {
  economyErrorKey,
  formatMoney,
  type EconomyState,
  type JobKey,
} from '../features/economy/state';
import { minutesLeft } from '../features/needs/state';
import { PlayerActions } from '../features/moderation/PlayerActions';
import { useEffectsText } from '../features/needs/useEffectsText';
import { JobPresentationEditor } from '../features/place/JobPresentationEditor';
import { useNow } from '../lib/useNow';

const ICONS: Record<JobKey, LucideIcon> = { courier: Bike, clerk: Store, gardener: Sprout };

export function WorkPage() {
  const { t } = useTranslation();
  return (
    <EconomyPage title={t('work.title')}>
      {(characterId, state, updatedAt) => (
        <Jobs characterId={characterId} state={state} updatedAt={updatedAt} />
      )}
    </EconomyPage>
  );
}

type Props = { characterId: string; state: EconomyState; updatedAt: number };

function Jobs({ characterId, state, updatedAt }: Props) {
  const { t } = useTranslation();
  const effects = useEffectsText();
  const command = useEconomyCommand(characterId);
  const sales = useMySales(characterId);
  const requests = useIncomingRequests(characterId);
  const now = Math.max(useNow(), updatedAt);
  const current = state.jobs.find((job) => job.key === state.work?.job);
  const openUntil = state.work?.available_until;
  const isOpen = Boolean(openUntil && Date.parse(openUntil) > now);
  const changeAt = state.work?.can_change_at;
  const locked = Boolean(changeAt && Date.parse(changeAt) > now);

  return (
    <>
      {command.error && <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>}
      {current ? (
        <section className="grid gap-3 rounded-card bg-brand p-6 text-white shadow-card">
          <h2 className="text-2xl text-white">{t(`work.jobs.${current.key}.name`)}</h2>
          <p>{t('work.salaryNext', { salary: formatMoney(current.daily_salary_cents) })}</p>
          <p>
            {t('work.sale', {
              price: formatMoney(current.service_price_cents),
              effects: effects(current.provider_effects),
            })}
          </p>
          <p role="status" className="font-semibold">
            {isOpen ? t('work.open', { minutes: minutesLeft(openUntil!, now) }) : t('work.closed')}
          </p>
          <Button
            variant="secondary"
            disabled={command.isPending}
            onClick={() => command.mutate({ type: 'set_service_open', open: !isOpen })}
          >
            {t(isOpen ? 'work.stop' : 'work.start', { hours: current.offer_hours })}
          </Button>
        </section>
      ) : (
        <p className="text-muted">{t('work.choose')}</p>
      )}
      {current && <JobPresentationEditor characterId={characterId} />}
      {requests.data && requests.data.length > 0 && (
        <Card>
          <h2 className="text-xl">{t('work.requests', { count: requests.data.length })}</h2>
          <ul className="mt-3 grid gap-3">
            {requests.data.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line p-3"
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold">{request.buyer_name}</span>
                  <span className="text-economie-text"> · {formatMoney(request.price_cents)}</span>
                </span>
                <span className="grid grid-cols-2 gap-2">
                  {[true, false].map((accept) => (
                    <Button
                      key={String(accept)}
                      variant={accept ? 'primary' : 'secondary'}
                      disabled={command.isPending}
                      aria-label={`${t(accept ? 'work.accept' : 'work.refuse')} : ${request.buyer_name}`}
                      onClick={() =>
                        command.mutate({ type: 'answer_request', request: request.id, accept })
                      }
                    >
                      {t(accept ? 'work.accept' : 'work.refuse')}
                    </Button>
                  ))}
                </span>
                <div className="w-full">
                  <PlayerActions characterId={request.buyer_id} name={request.buyer_name} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {current && (
        <Card>
          <h2 className="text-xl">{t('work.sales')}</h2>
          {sales.data?.length ? (
            <ul className="mt-3 grid gap-2">
              {sales.data.map((sale) => (
                <li key={sale.sold_at} className="flex flex-wrap justify-between gap-2">
                  <span className="break-words">{sale.buyer_name}</span>
                  <span className="font-semibold text-economie-text">
                    +{formatMoney(sale.price_cents)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">{t('work.noSales')}</p>
          )}
        </Card>
      )}
      {locked && <p className="text-sm text-muted">{t('work.changeLocked')}</p>}
      <ul className="grid gap-4 md:grid-cols-3">
        {state.jobs.map((job) => {
          const Icon = ICONS[job.key];
          const chosen = job.key === current?.key;
          return (
            <li key={job.key}>
              <Card>
                <div className="grid gap-3">
                  <span className="grid size-11 place-items-center rounded-control bg-economie-tint text-economie-text">
                    <Icon aria-hidden size={22} />
                  </span>
                  <h2 className="text-xl">{t(`work.jobs.${job.key}.name`)}</h2>
                  <p className="text-sm text-muted">{t(`work.jobs.${job.key}.body`)}</p>
                  <p className="font-semibold text-economie-text">
                    {t('work.salary', { salary: formatMoney(job.daily_salary_cents) })}
                  </p>
                  <p className="text-sm">
                    {t('work.service', {
                      price: formatMoney(job.service_price_cents),
                      effects: effects(job.buyer_effects),
                    })}
                  </p>
                  <p className="text-sm text-muted">
                    {t('work.cost', { effects: effects(job.provider_effects) })} ·{' '}
                    {t('work.minEnergy', { value: job.min_energy })}
                  </p>
                  <Button
                    variant={chosen ? 'secondary' : 'primary'}
                    disabled={chosen || locked || command.isPending}
                    onClick={() => command.mutate({ type: 'take_job', job: job.key })}
                  >
                    {t(chosen ? 'work.current' : 'work.take')}
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </>
  );
}
