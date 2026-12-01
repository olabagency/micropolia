import { BedDouble, Briefcase, House, Landmark, Map, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { useInComa, useMyCharacters } from '../features/character/queries';
import { Celebrations } from '../features/citizenship/Celebrations';
import { SidebarHud } from '../features/citizenship/Hud';
import { useIncomingRequests } from '../features/economy/queries';
import { usePresenceHeartbeat } from '../features/place/queries';
import { MobileTabBar } from './MobileTabBar';
import { HubRow } from './shell/HubRow';
import { MainMenu } from './shell/MainMenu';
import { TopStatusBar } from './shell/TopStatusBar';

type TabLabel = 'nav.home' | 'nav.map' | 'nav.place' | 'nav.housing' | 'nav.work';
type Tab = { to: string; label: TabLabel; icon: LucideIcon; accent: string };

/** Barre du bas sur mobile. La couleur de la bille est claire : l'icône choisie est sombre. */
const TABS: Tab[] = [
  { to: '/', label: 'nav.home', icon: House, accent: '#8fd3f4' },
  { to: '/plan', label: 'nav.map', icon: Map, accent: '#a6e3a1' },
  { to: '/place', label: 'nav.place', icon: Landmark, accent: '#f6c453' },
  { to: '/logement', label: 'nav.housing', icon: BedDouble, accent: '#f7a8c8' },
  { to: '/travail', label: 'nav.work', icon: Briefcase, accent: '#b9a7ff' },
];

/**
 * Coque de l'app : barre du haut, quatre grandes icônes, menu de gauche en trois groupes
 * (sur mobile : menu déroulant et barre du bas), puis la page.
 */
export function AppShell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const inComa = useInComa();
  // Dans le coma : ni présence, ni requêtes de jeu (le serveur les refuse de toute façon).
  const mine = useMyCharacters().data?.[0]?.id;
  const characterId = inComa ? undefined : mine;
  usePresenceHeartbeat(characterId);
  /** Demandes de service en attente : elles font clignoter « Mon boulot ». */
  const pending = useIncomingRequests(characterId).data?.length ?? 0;

  return (
    <div className="mx-auto max-w-[1280px] p-3 pb-32 sm:p-5 lg:pb-8">
      <TopStatusBar pending={pending} />
      <HubRow />
      <div className="mt-5 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-5 grid gap-5">
            {!inComa && <SidebarHud />}
            <MainMenu pending={pending} />
          </div>
        </aside>
        <main className="min-w-0">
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
      {!inComa && <Celebrations />}
      {!inComa && (
        <MobileTabBar
          items={TABS.map((tab) => ({
            to: tab.to,
            label: t(tab.label),
            icon: tab.icon,
            accent: tab.accent,
            badge: tab.to === '/travail' ? pending : 0,
          }))}
        />
      )}
    </div>
  );
}
