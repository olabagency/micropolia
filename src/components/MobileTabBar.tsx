import type { LucideIcon } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import MeniscusTabBar, { type MeniscusItem } from '@/components/ui/meniscus-liquid-tab-bar';
import { getResolvedTheme, subscribeResolvedTheme } from '../features/theme/theme';

export type TabItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Couleur de la bille quand l'onglet est choisi. Elle porte une icône sombre : claire. */
  accent: string;
  /** Nombre à signaler sur l'onglet (demandes en attente), 0 pour rien. */
  badge?: number;
};

const matches = (pathname: string, to: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

/** Barre de navigation du bas pour mobile : un liquide dont la bille suit la page ouverte. */
export function MobileTabBar({ items }: { items: TabItem[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const theme = useSyncExternalStore(subscribeResolvedTheme, getResolvedTheme);

  // Hors des onglets (Objectifs, Journal…), la bille reste sur le dernier onglet visité.
  const found = items.findIndex((item) => matches(pathname, item.to));
  const [last, setLast] = useState(0);
  if (found !== -1 && found !== last) setLast(found);
  const value = found === -1 ? last : found;

  const tabs: MeniscusItem[] = items.map(({ icon: Icon, label, accent }) => ({
    label,
    accent,
    icon: <Icon strokeWidth={1.8} />,
  }));

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <nav aria-label={t('nav.label')} className="relative w-full max-w-[460px]">
        <MeniscusTabBar
          items={tabs}
          value={value}
          onChange={(index) => {
            const target = items[index];
            if (target) navigate(target.to);
          }}
          theme={theme}
          ariaLabel={t('nav.label')}
        />
        {/* La barre ne sait pas afficher de nombre : on le pose au-dessus de l'onglet concerné. */}
        {items.map(
          (item, index) =>
            !!item.badge && (
              <span
                key={item.to}
                className="pointer-events-none absolute top-1 grid min-w-6 -translate-x-1/2 place-items-center rounded-full bg-famille px-1.5 text-xs leading-6 font-bold text-white"
                style={{
                  left: `calc(clamp(26px, 10.5%, 54px) + (100% - 2 * clamp(26px, 10.5%, 54px)) / ${items.length} * ${index + 0.5} + 14px)`,
                }}
              >
                <span aria-hidden>{item.badge}</span>
                <span className="sr-only">{t('nav.pending', { count: item.badge })}</span>
              </span>
            ),
        )}
      </nav>
    </div>
  );
}
