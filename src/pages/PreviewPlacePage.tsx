import { useTranslation } from 'react-i18next';
import type { PlaceKey } from '../features/city/places';
import { Planned } from '../features/places/Planned';
import { PlaceHero } from '../features/places/PlaceHero';

/** Lieu dont la fonction n'est pas encore construite : page d'attente fondée sur la roadmap. */
export function PreviewPlacePage({ placeKey }: { placeKey: PlaceKey }) {
  const { t } = useTranslation();
  return (
    <div className="grid max-w-3xl gap-5">
      <PlaceHero placeKey={placeKey}>
        <p className="w-fit rounded-full bg-card/70 px-3 py-1 text-sm font-semibold">
          {t('city.soon')}
        </p>
      </PlaceHero>
      <Planned placeKey={placeKey} />
    </div>
  );
}
