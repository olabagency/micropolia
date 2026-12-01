import { Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedNumber } from '../../components/motion/AnimatedNumber';
import { Button, Card, ErrorMessage } from '../../components/ui';
import { useMyCharacters } from '../character/queries';
import { useEconomy } from './queries';
import { formatMoney, type EconomyState } from './state';

export function WalletPill({ cents }: { cents: number }) {
  const { t } = useTranslation();
  return (
    <p className="inline-flex min-h-11 items-center gap-2 rounded-full bg-economie-tint px-4 font-semibold text-economie-text">
      <Wallet aria-hidden size={18} />
      <span className="sr-only">{t('economy.balance')}</span>
      <AnimatedNumber value={cents} format={formatMoney} />
    </p>
  );
}

type Props = {
  title: string;
  children: (characterId: string, state: EconomyState, updatedAt: number) => ReactNode;
};

/** Cadre commun des pages d'argent : titre, solde, chargement et erreur. */
export function EconomyPage({ title, children }: Props) {
  const characterId = useMyCharacters().data?.[0]?.id;
  if (!characterId) return null; // CharacterGate garantit qu'il existe.
  return (
    <Loaded characterId={characterId} title={title}>
      {children}
    </Loaded>
  );
}

function Loaded({ characterId, title, children }: Props & { characterId: string }) {
  const { t } = useTranslation();
  const economy = useEconomy(characterId);
  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-banner flex-1">{title}</h1>
        {economy.data && <WalletPill cents={economy.data.balance_cents} />}
      </header>
      {economy.data ? (
        children(characterId, economy.data, economy.dataUpdatedAt)
      ) : (
        <Card>
          {economy.isError ? (
            <div className="grid gap-4">
              <ErrorMessage>{t('economy.loadError')}</ErrorMessage>
              <Button disabled={economy.isFetching} onClick={() => void economy.refetch()}>
                {t('common.retry')}
              </Button>
            </div>
          ) : (
            <p role="status" className="text-muted">
              {t('common.loading')}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
