import { Hammer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StaggerItem, StaggerList } from '../../components/motion/Stagger';
import { Card } from '../../components/ui';
import { PLACES, type PlaceKey } from '../city/places';

/** Ce que le lieu proposera : les fonctions prévues par la roadmap, pas encore construites. */
export function Planned({ placeKey }: { placeKey: PlaceKey }) {
  const { t } = useTranslation();
  const place = PLACES.find((p) => p.key === placeKey)!;
  if (place.features.length === 0) return null;
  return (
    <Card>
      <section aria-labelledby={`planned-${placeKey}`} className="grid gap-4">
        <h2 id={`planned-${placeKey}`} className="flex items-center gap-2 text-xl">
          <Hammer aria-hidden size={20} />
          {t('placePages.planned')}
        </h2>
        <p className="text-muted">{t(`placePages.${placeKey}.intro` as 'placePages.planned')}</p>
        <StaggerList className="grid gap-2">
          {place.features.map((feature) => (
            <StaggerItem key={feature} className="rounded-control bg-page px-4 py-3">
              <p className="font-semibold">
                {t(`placePages.${placeKey}.features.${feature}.title` as 'placePages.planned')}
              </p>
              <p className="text-sm text-muted">
                {t(`placePages.${placeKey}.features.${feature}.body` as 'placePages.planned')}
              </p>
            </StaggerItem>
          ))}
        </StaggerList>
      </section>
    </Card>
  );
}
