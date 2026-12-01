import { Ghost, Heart } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Illustration } from '../../components/art/Illustration';
import { Button, Card, ErrorMessage } from '../../components/ui';
import { formatMoney } from '../economy/state';
import type { ComaSummary } from './coma';

type Props = {
  summary: ComaSummary;
  /** Aperçu : rien n'est envoyé. */
  preview?: boolean;
  releasing?: boolean;
  error?: string | null;
  onRelease?: (confirmation: string) => void;
};

/** Page de coma : « Choix cornélien » et « Résumé de vie ». Les sorties payantes arrivent avec la mort (P3). */
export function ComaView({ summary, preview = false, releasing = false, error, onRelease }: Props) {
  const { t } = useTranslation();
  const [confirmation, setConfirmation] = useState('');
  const fullName = `${summary.first_name} ${summary.last_name}`;
  const price = (key: 'leave' | 'ghost') => summary.options.find((o) => o.key === key)?.price ?? 0;
  const when = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(summary.coma_at));

  const facts: [string, string][] = [
    [t('coma.facts.lastName'), summary.last_name],
    [t('coma.facts.firstName'), summary.first_name],
    [t('coma.facts.when'), when],
    [t('coma.facts.age'), t('profile.age', { count: summary.age })],
    [
      t('coma.facts.rank'),
      t(`citizenship.levels.${summary.rank_key}` as 'citizenship.levels.newcomer'),
    ],
    [
      t('coma.facts.job'),
      summary.job_key
        ? t(`work.jobs.${summary.job_key}.name` as 'work.jobs.clerk.name')
        : t('profileHub.noJob'),
    ],
    [t('coma.facts.family'), t('coma.single')],
    [t('coma.facts.children'), '0'],
    [t('coma.facts.wealth'), formatMoney(summary.balance_cents)],
    [t('coma.facts.medals'), String(summary.achievements)],
    [t('coma.facts.friends'), '0'],
  ];

  return (
    <div className="grid gap-5">
      <h1 className="page-banner">{t('coma.title')}</h1>
      {preview && (
        <p
          role="note"
          className="rounded-control bg-page px-4 py-2 text-sm font-semibold text-muted"
        >
          {t('coma.preview')}
        </p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card>
          <section
            aria-labelledby="coma-choice"
            className="grid justify-items-center gap-4 text-center"
          >
            <h2 id="coma-choice" className="mr-auto text-xl">
              {t('coma.choice')}
            </h2>
            <Illustration name="coma" alt="" className="h-48 w-auto" />
            <p className="font-title text-xl font-extrabold text-danger">{t('coma.inComa')}</p>
            <p className="text-muted">{t('coma.possibilities')}</p>
            <div className="grid w-full gap-3">
              <Button variant="secondary" disabled aria-describedby="coma-soon">
                <Heart aria-hidden size={18} />
                {t('coma.leave', { price: price('leave') })}
              </Button>
              <Button variant="secondary" disabled aria-describedby="coma-soon">
                <Ghost aria-hidden size={18} />
                {t('coma.ghost', { price: price('ghost') })}
              </Button>
              <p id="coma-soon" className="text-sm text-muted">
                {t('coma.soon')}
              </p>
            </div>
            <form
              className="grid w-full gap-3 border-t border-line pt-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!preview) onRelease?.(confirmation);
              }}
            >
              <p>
                {t('coma.releaseIntro')} <u>{t('coma.irreversible')}</u> {t('coma.releaseOutro')}
              </p>
              <label className="grid gap-1.5 text-left">
                <span className="text-sm font-semibold">
                  {t('coma.confirmLabel', { name: fullName })}
                </span>
                <input
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  autoComplete="off"
                  className="min-h-11 w-full rounded-control border border-field-line bg-field px-4 text-base text-ink"
                />
              </label>
              {error && <ErrorMessage>{error}</ErrorMessage>}
              <Button type="submit" disabled={preview || releasing || confirmation.trim() === ''}>
                {t('coma.release')}
              </Button>
            </form>
          </section>
        </Card>
        <Card>
          <section aria-labelledby="coma-summary">
            <h2 id="coma-summary" className="mb-3 text-xl">
              {t('coma.summary')}
            </h2>
            <dl className="grid gap-1.5">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-wrap gap-x-2">
                  <dt className="font-bold">{label} :</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </Card>
      </div>
    </div>
  );
}
