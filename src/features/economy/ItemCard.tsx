import { BookOpen, Coffee, Croissant, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '../../components/ui';
import { useEffectsText } from '../needs/useEffectsText';
import type { Item, ItemKey } from './state';

const ICONS: Record<ItemKey, LucideIcon> = {
  bread: Croissant,
  meal: UtensilsCrossed,
  coffee: Coffee,
  novel: BookOpen,
};

type Props = {
  item: Item;
  detail: string;
  label: string;
  disabled: boolean;
  onClick: () => void;
};

/** Un objet, à acheter ou à utiliser. Sert au centre commercial et à « Mon sac ». */
export function ItemCard({ item, detail, label, disabled, onClick }: Props) {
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
