import {
  BedDouble,
  BookOpen,
  Briefcase,
  House,
  Landmark,
  LogOut,
  Mail,
  Map,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useSignOut } from '../features/auth/useSignOut';
import { useMyCharacters } from '../features/character/queries';
import { useIncomingRequests } from '../features/economy/queries';
import { Celebrations } from '../features/citizenship/Celebrations';
import { CompactHud, SidebarHud } from '../features/citizenship/Hud';
import { usePresenceHeartbeat } from '../features/place/queries';
import { ThemePicker } from '../features/theme/ThemePicker';
import { Logo } from './Logo';
import { Button } from './ui';

type NavLabel =
  | 'nav.home'
  | 'nav.map'
  | 'nav.place'
  | 'nav.housing'
  | 'nav.work'
  | 'nav.messages'
  | 'nav.journal';
type NavItem = { to: string; label: NavLabel; icon: LucideIcon };

// Une entrée s'ajoute seulement quand son écran existe (voir DESIGN.md).
const HOME: NavItem = { to: '/', label: 'nav.home', icon: House };
const HOUSING: NavItem = { to: '/logement', label: 'nav.housing', icon: BedDouble };
const WORK: NavItem = { to: '/travail', label: 'nav.work', icon: Briefcase };

const MAP: NavItem = { to: '/plan', label: 'nav.map', icon: Map };
const PLACE: NavItem = { to: '/place', label: 'nav.place', icon: Landmark };
// Services et Centre commercial s'ouvrent depuis le plan de la cité ; les réglages, depuis « Paramètres ».
const MESSAGES: NavItem = { to: '/messages', label: 'nav.messages', icon: Mail };
const JOURNAL: NavItem = { to: '/journal', label: 'nav.journal', icon: BookOpen };
/** Menu horizontal fixe, en haut de chaque écran. */
const TOP_BAR: NavItem[] = [HOME, MESSAGES, PLACE, JOURNAL];
const SIDEBAR: NavItem[] = [HOME, MAP, PLACE, HOUSING, WORK];
const BOTTOM_BAR: NavItem[] = SIDEBAR;

export function AppShell() {
  const { t } = useTranslation();
  const signOut = useSignOut();
  const { pathname } = useLocation();
  const characterId = useMyCharacters().data?.[0]?.id;
  usePresenceHeartbeat(characterId);
  const pending = useIncomingRequests(characterId).data?.length ?? 0;
  /** Seul « Travail » signale des demandes en attente. */
  const alertFor = (to: string) => (to === '/travail' ? pending : 0);

  return (
    <div className="mx-auto flex max-w-[1440px] gap-5 p-4 pb-28 lg:p-5">
      <aside className="sticky top-5 hidden h-[calc(100dvh-2.5rem)] w-[248px] shrink-0 flex-col rounded-card bg-card p-4 shadow-card lg:flex">
        <div className="mb-4 px-1 pt-1">
          <Logo />
        </div>
        <SidebarHud />
        <nav aria-label={t('nav.label')} className="grid gap-1">
          {SIDEBAR.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={`flex min-h-11 items-center gap-3 rounded-control px-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white aria-[current=page]:shadow-card ${alertFor(to) ? 'attention' : ''}`}
            >
              <span className="grid size-8 place-items-center rounded-[10px] bg-white/15">
                <Icon aria-hidden size={18} />
              </span>
              {t(label)}
              <PendingBadge count={alertFor(to)} className="ml-auto" />
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid justify-items-center gap-4">
          <ThemePicker />
          <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            <LogOut aria-hidden size={18} />
            {t('common.signOut')}
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-2 z-20 mb-5 flex items-center gap-2 rounded-full bg-card/95 p-1.5 shadow-card backdrop-blur lg:top-5">
          <div className="lg:hidden">
            <CompactHud />
          </div>
          <nav aria-label={t('nav.topLabel')} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
            {TOP_BAR.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold whitespace-nowrap aria-[current=page]:bg-brand aria-[current=page]:text-white aria-[current=page]:shadow-card"
              >
                {({ isActive }) => (
                  <>
                    <Icon aria-hidden size={18} />
                    {/* Sur petit écran, seule la page active garde son texte. */}
                    <span className={isActive ? '' : 'sr-only sm:not-sr-only'}>{t(label)}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <Link
            to="/parametres"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 font-semibold"
          >
            <Settings aria-hidden size={18} />
            <span className="sr-only sm:not-sr-only">{t('nav.settings')}</span>
          </Link>
        </header>
        <main>
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <nav
        aria-label={t('nav.label')}
        className="fixed inset-x-0 bottom-0 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {BOTTOM_BAR.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={`relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted aria-[current=page]:text-link ${alertFor(to) ? 'attention' : ''}`}
          >
            <Icon aria-hidden size={22} />
            {t(label)}
            <PendingBadge count={alertFor(to)} className="absolute top-1 right-2" />
          </NavLink>
        ))}
      </nav>
      <Celebrations />
    </div>
  );
}

/** Nombre de demandes en attente, lisible aussi sans couleur ni animation. */
function PendingBadge({ count, className }: { count: number; className: string }) {
  const { t } = useTranslation();
  if (!count) return null;
  return (
    <span
      className={`grid min-w-6 place-items-center rounded-full bg-famille px-1.5 text-xs leading-6 font-bold text-white ${className}`}
    >
      <span aria-hidden>{count}</span>
      <span className="sr-only">{t('nav.pending', { count })}</span>
    </span>
  );
}
