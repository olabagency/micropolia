import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '../components/ui';
import { EconomyPage } from '../features/economy/EconomyPage';
import { ItemCard } from '../features/economy/ItemCard';
import { useEconomyCommand } from '../features/economy/queries';
import { economyErrorKey, formatMoney, type EconomyState } from '../features/economy/state';

export function ShopPage() {
  const { t } = useTranslation();
  return (
    <EconomyPage title={t('shop.title')}>
      {(characterId, state) => <Shop characterId={characterId} state={state} />}
    </EconomyPage>
  );
}

function Shop({ characterId, state }: { characterId: string; state: EconomyState }) {
  const { t } = useTranslation();
  const command = useEconomyCommand(characterId);
  const inBag = state.items.reduce((sum, item) => sum + item.owned, 0);

  return (
    <>
      {command.error && <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>}
      <p className="text-muted">
        {t('shop.bagLink', { count: inBag })}{' '}
        <Link to="/sac" className="font-semibold text-link underline">
          {t('shop.openBag')}
        </Link>
      </p>
      <section className="grid gap-3">
        <h2 className="text-xl">{t('shop.stall')}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {state.items
            .filter((item) => item.on_sale)
            .map((item) => {
              const full = item.owned >= item.max_owned;
              const poor = state.balance_cents < item.price_cents;
              return (
                <ItemCard
                  key={item.key}
                  item={item}
                  detail={formatMoney(item.price_cents)}
                  label={t(full ? 'shop.full' : poor ? 'shop.tooExpensive' : 'shop.buy')}
                  disabled={command.isPending || full || poor}
                  onClick={() =>
                    command.mutate({ type: 'buy_item', item: item.key, price: item.price_cents })
                  }
                />
              );
            })}
        </ul>
      </section>
    </>
  );
}
