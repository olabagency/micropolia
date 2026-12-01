import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Card, ErrorMessage, buttonStyles } from '../components/ui';
import { EconomyPage } from '../features/economy/EconomyPage';
import { ItemCard } from '../features/economy/ItemCard';
import { useEconomyCommand } from '../features/economy/queries';
import { economyErrorKey, type EconomyState } from '../features/economy/state';

/** Mon sac : les objets achetés, à utiliser quand il faut. */
export function BagPage() {
  const { t } = useTranslation();
  return (
    <EconomyPage title={t('menu.items.bag')}>
      {(characterId, state) => <Bag characterId={characterId} state={state} />}
    </EconomyPage>
  );
}

function Bag({ characterId, state }: { characterId: string; state: EconomyState }) {
  const { t } = useTranslation();
  const command = useEconomyCommand(characterId);
  const bag = state.items.filter((item) => item.owned > 0);

  return (
    <>
      <p className="text-muted">{t('bag.intro')}</p>
      {command.error && <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>}
      {bag.length === 0 ? (
        <Card>
          <div className="grid gap-4">
            <p>{t('shop.emptyBag')}</p>
            <Link to="/centre-commercial" className={buttonStyles.primary}>
              {t('bag.goShop')}
            </Link>
          </div>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {bag.map((item) => (
            <ItemCard
              key={item.key}
              item={item}
              detail={t('shop.owned', { count: item.owned })}
              label={t('shop.use')}
              disabled={command.isPending}
              onClick={() => command.mutate({ type: 'use_item', item: item.key })}
            />
          ))}
        </ul>
      )}
    </>
  );
}
