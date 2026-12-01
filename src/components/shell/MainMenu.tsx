import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { NavLink } from 'react-router';
import { useInComa } from '../../features/character/queries';
import { isComaPage } from '../../features/coma/coma';
import { DISCORD_URL } from '../../lib/links';
import { MENU_GROUPS } from './menu';

/** Menu de gauche : trois groupes de gros boutons. La page ouverte passe en rouge. */
export function MainMenu({ pending = 0 }: { pending?: number }) {
  const { t } = useTranslation();
  const inComa = useInComa();
  return (
    <nav aria-label={t('nav.label')} className="grid gap-5">
      {MENU_GROUPS.map((group, index) => (
        <ul key={index} className="grid gap-2.5">
          {group.map(({ key, to, icon: Icon, soon }) => (
            <li key={to}>
              {inComa && !isComaPage(to) ? (
                <span
                  aria-disabled="true"
                  className="candy cursor-not-allowed opacity-40 saturate-50"
                >
                  <Icon aria-hidden size={18} />
                  {t(`menu.items.${key}`)}
                  <Lock aria-hidden size={14} className="ml-auto" />
                  <span className="sr-only">{t('coma.locked')}</span>
                </span>
              ) : (
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    `candy relative ${isActive ? 'candy-hot' : ''} ${key === 'work' && pending > 0 ? 'attention' : ''}`
                  }
                >
                  <Icon aria-hidden size={18} />
                  {t(`menu.items.${key}`)}
                  {soon && (
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] tracking-wide uppercase">
                      {t('city.soon')}
                    </span>
                  )}
                  {key === 'work' && pending > 0 && (
                    <span className="absolute -top-2 -right-2 grid min-w-6 place-items-center rounded-full bg-[#ffd23f] px-1.5 text-xs leading-6 font-bold text-[#1d1650] shadow-card">
                      <span aria-hidden>{pending}</span>
                      <span className="sr-only">{t('nav.pending', { count: pending })}</span>
                    </span>
                  )}
                </NavLink>
              )}
            </li>
          ))}
        </ul>
      ))}
      {inComa && (
        <NavLink
          to="/coma"
          end
          className={({ isActive }) => `candy ${isActive ? 'candy-hot' : ''}`}
        >
          {t('coma.menu')}
        </NavLink>
      )}
      {DISCORD_URL && (
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto grid size-14 place-items-center rounded-full bg-[#5865f2] text-white shadow-[0_4px_0_0_rgb(24_18_80/55%)]"
          aria-label={t('menu.discord')}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-8" fill="currentColor">
            <path d="M19.6 5.3A16.4 16.4 0 0 0 15.5 4l-.2.4c1.4.3 2 .8 2.7 1.3a11 11 0 0 0-10 0c.7-.5 1.4-1 2.8-1.3L10.5 4a16.4 16.4 0 0 0-4.1 1.3C3.8 9.2 3.1 13 3.4 16.8a16.5 16.5 0 0 0 5 2.5l1.1-1.8c-.6-.2-1.200-.5-1.800-.9l.4-.3a11.700 11.700 0 0 0 9.800 0l.4.300c-.6.400-1.200.700-1.800.900l1.100 1.800a16.500 16.500 0 0 0 5-2.500c.4-4.400-.7-8.200-2.900-11.500ZM9.500 14.500c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2Zm5 0c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2Z" />
          </svg>
        </a>
      )}
    </nav>
  );
}
