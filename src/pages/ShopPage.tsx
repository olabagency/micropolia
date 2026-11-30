import { BookOpen, Coffee, Croissant, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../components/ui';
import { EconomyPage } from '../features/economy/EconomyPage';
import { useEconomyCommand } from '../features/economy/queries';
import {
  economyErrorKey,
  formatMoney,
  type EconomyState,
  type Item,
  type ItemKey,
} from '../features/economy/state';
import { useEffectsText } from '../features/needs/useEffectsText';

const ICONS: Record<ItemKey, LucideIcon> = {
  bread: Croissant,
  meal: UtensilsCrossed,
  coffee: Coffee,
  novel: BookOpen,
};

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
  const bag = state.items.filter((item) => item.owned > 0);

  return (
    <>
      {command.error && <ErrorMessage>{t(economyErrorKey(command.error.message))}</ErrorMessage>}
      <section className="grid gap-3">
        <h2 className="text-xl">{t('shop.bag')}</h2>
        {bag.length === 0 ? (
          <p className="text-muted">{t('shop.emptyBag')}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      </section>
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

type CardProps = {
  item: Item;
  detail: string;
  label: string;
  disabled: boolean;
  onClick: () => void;
};

function ItemCard({ item, detail, label, disabled, onClick }: CardProps) {
  const { t } = useTranslation();
  const effects = useEffectsText();
  const Icon = ICONS[item.key];
  const name = t(`shop.items.${item.key}`);
  return (
    <li>
      <Card>
        <div className="grid gap-2">
          <span className="grid size-11 place-items-center rounded-control bg-economie-tint text-economie-text">
            <Icon aria-hidden size={22} />
          </span>
          <h3 className="font-semibold">{name}</h3>
          <p className="text-sm text-muted">{effects(item.effects)}</p>
          <p className="font-semibold text-economie-text">{detail}</p>
          <Button aria-label={`${label} : ${name}`} disabled={disabled} onClick={onClick}>
            {label}
          </Button>
        </div>
      </Card>
    </li>
  );
}
