import { useTranslation } from 'react-i18next';
import { StaggerItem, StaggerList } from '../components/motion/Stagger';
import { Card, ErrorMessage } from '../components/ui';
import { WalletPill } from '../features/economy/EconomyPage';
import { formatMoney } from '../features/economy/state';
import { useMyCharacters } from '../features/character/queries';
import { useEconomy } from '../features/economy/queries';
import { Planned } from '../features/places/Planned';
import { PlaceHero } from '../features/places/PlaceHero';
import { useStatement } from '../features/places/queries';
import { formatSeen } from '../lib/cityDate';

const KINDS = ['starting_grant', 'salary', 'purchase', 'service', 'rent'] as const;
type Kind = (typeof KINDS)[number];
const isKind = (value: string): value is Kind => KINDS.includes(value as Kind);

/** Banque centrale : le solde et le relevé de compte. Épargne et prêts viendront ensuite. */
export function BankPage() {
  const characterId = useMyCharacters().data?.[0]?.id;
  if (!characterId) return null; // CharacterGate garantit qu'il existe.
  return <Bank characterId={characterId} />;
}

function Bank({ characterId }: { characterId: string }) {
  const { t } = useTranslation();
  const economy = useEconomy(characterId);
  const statement = useStatement(characterId);

  return (
    <div className="grid max-w-3xl gap-5">
      <PlaceHero placeKey="bank">
        {economy.data && <WalletPill cents={economy.data.balance_cents} />}
      </PlaceHero>
      <Card>
        <section aria-labelledby="statement-title" className="grid gap-3">
          <h2 id="statement-title" className="text-xl">
            {t('bank.statement')}
          </h2>
          {statement.isError && <ErrorMessage>{t('bank.loadError')}</ErrorMessage>}
          {statement.isPending && (
            <p role="status" className="text-muted">
              {t('common.loading')}
            </p>
          )}
          {statement.data?.length === 0 && <p className="text-muted">{t('bank.empty')}</p>}
          <StaggerList className="grid">
            {statement.data?.map((row) => {
              const amount = Number(row.amount_cents);
              return (
                <StaggerItem
                  key={row.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-dotted border-field-line py-3 last:border-b-0"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {isKind(row.kind) ? t(`bank.kinds.${row.kind}`) : row.kind}
                    </span>
                    <span className="block text-sm text-muted">
                      {formatSeen(new Date(row.created_at))}
                    </span>
                  </span>
                  <span className="text-right">
                    <span
                      className={`block font-semibold ${amount < 0 ? 'text-danger' : 'text-economie-text'}`}
                    >
                      {amount > 0 ? '+' : ''}
                      {formatMoney(amount)}
                    </span>
                    <span className="block text-sm text-muted">
                      {t('bank.balanceAfter', {
                        balance: formatMoney(Number(row.balance_after_cents)),
                      })}
                    </span>
                  </span>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </section>
      </Card>
      <Planned placeKey="bank" />
    </div>
  );
}
