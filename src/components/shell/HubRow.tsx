import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { Illustration } from '../art/Illustration';
import { HUB } from './menu';

/** Les quatre grandes icônes de la cité, sous la barre du haut : plan, boîte postale, place, journal. */
export function HubRow() {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('hub.label')} className="mt-4 flex justify-center gap-1 sm:gap-8">
      {HUB.map(({ key, to, art }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `group grid w-[22%] max-w-36 justify-items-center gap-0.5 rounded-card px-1 pt-1 pb-1.5 text-center ${isActive ? 'bg-card shadow-card' : ''}`
          }
        >
          <Illustration
            name={art}
            className="size-14 transition-transform duration-200 group-hover:-translate-y-1 sm:size-24"
          />
          <span className="font-title text-xs leading-tight font-bold text-link italic sm:text-base">
            {t(`hub.${key}`)}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}
