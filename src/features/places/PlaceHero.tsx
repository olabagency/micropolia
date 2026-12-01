import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLACES, TONES, type PlaceKey } from '../city/places';

/** Bandeau d'un lieu du plan : couleur du domaine, icône, nom et description. */
export function PlaceHero({ placeKey, children }: { placeKey: PlaceKey; children?: ReactNode }) {
  const { t } = useTranslation();
  const place = PLACES.find((p) => p.key === placeKey)!;
  const Icon = place.icon;
  return (
    <header className={`grid gap-3 rounded-card p-5 shadow-card sm:p-6 ${TONES[place.domain]}`}>
      <Link
        to="/plan"
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold underline"
      >
        <ArrowLeft aria-hidden size={16} />
        {t('city.backToMap')}
      </Link>
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-control bg-card/70">
          <Icon aria-hidden size={28} />
        </span>
        <div className="min-w-0">
          <h1 className="text-3xl break-words">{t(`city.places.${placeKey}`)}</h1>
          <p className="mt-1">{t(`city.descriptions.${placeKey}`)}</p>
        </div>
      </div>
      {children}
    </header>
  );
}
