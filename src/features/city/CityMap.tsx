import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLACES, TONES, type Place } from './places';
import { StreetPlan } from './StreetPlan';

/** Plan de la cité, sur l'accueil du joueur connecté. */
export function CityMap() {
  const { t } = useTranslation();
  return (
    <section
      aria-labelledby="city-title"
      className="grid gap-4 rounded-card bg-card p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="city-title" className="text-xl">
          {t('city.title')}
        </h2>
        <p className="text-sm text-muted">{t('city.hint')}</p>
      </div>

      <div className="relative aspect-[1000/640] w-full overflow-hidden rounded-control">
        <StreetPlan />
        {/* Repères décoratifs ici : la liste en dessous porte les noms et les liens au clavier. */}
        {PLACES.map((place) => (
          <Marker key={place.key} place={place} />
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {PLACES.map(({ key, icon: Icon, domain, to }) => {
          const content = (
            <>
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${TONES[domain]}`}
              >
                <Icon aria-hidden size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold break-words">
                  {t(`city.places.${key}`)}
                </span>
                {!to && <span className="block text-xs text-muted">{t('city.soon')}</span>}
              </span>
            </>
          );
          const box = 'flex min-h-14 items-center gap-2 rounded-control border p-2';
          return (
            <li key={key}>
              {to ? (
                <Link to={to} className={`${box} border-field-line`}>
                  {content}
                </Link>
              ) : (
                <div className={`${box} border-line`}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Marker({ place }: { place: Place }) {
  const { t } = useTranslation();
  const { key, x, y, icon: Icon, domain, to } = place;
  const body = (
    <>
      <span
        className={`grid size-8 place-items-center rounded-full border-2 shadow-card sm:size-11 ${TONES[domain]} ${to ? 'border-current' : 'border-line opacity-75'}`}
      >
        <Icon aria-hidden className="size-4 sm:size-5" />
      </span>
      <span className="hidden rounded-full bg-card px-2 py-0.5 text-xs font-semibold whitespace-nowrap shadow-card md:block">
        {t(`city.places.${key}`)}
      </span>
    </>
  );
  // Sur petit écran, seuls les lieux ouverts sont placés, pour éviter les chevauchements.
  const position = `absolute -translate-x-1/2 -translate-y-1/2 justify-items-center gap-1 ${to ? 'grid' : 'hidden sm:grid'}`;
  const style = { left: `${x}%`, top: `${y}%` };

  return to ? (
    <Link
      to={to}
      tabIndex={-1}
      aria-hidden
      className={`${position} transition hover:scale-110`}
      style={style}
    >
      {body}
    </Link>
  ) : (
    <span aria-hidden className={position} style={style}>
      {body}
    </span>
  );
}
