import {
  Backpack,
  CircleHelp,
  Home,
  Medal,
  Newspaper,
  Shapes,
  ShoppingBag,
  Target,
  UserRound,
  Users,
  Briefcase,
  type LucideIcon,
} from 'lucide-react';
import type { ArtKey } from '../art/Illustration';

export type MenuKey =
  | 'home'
  | 'objectives'
  | 'achievements'
  | 'bag'
  | 'profile'
  | 'housing'
  | 'family'
  | 'work'
  | 'kiosk'
  | 'shop'
  | 'faq';

export type MenuItem = {
  key: MenuKey;
  to: string;
  icon: LucideIcon;
  /** Page d'attente : sa fonction n'est pas encore construite. */
  soon?: boolean;
};

/** Menu de gauche, en trois groupes. Une page s'y ajoute quand son écran existe. */
export const MENU_GROUPS: MenuItem[][] = [
  [
    { key: 'home', to: '/', icon: Home },
    { key: 'objectives', to: '/objectifs', icon: Target },
    { key: 'achievements', to: '/succes', icon: Medal },
  ],
  [
    { key: 'bag', to: '/sac', icon: Backpack },
    { key: 'profile', to: '/profil', icon: UserRound },
    { key: 'housing', to: '/logement', icon: Shapes },
    { key: 'family', to: '/famille', icon: Users, soon: true },
    { key: 'work', to: '/travail', icon: Briefcase },
  ],
  [
    { key: 'kiosk', to: '/presse', icon: Newspaper, soon: true },
    { key: 'shop', to: '/centre-commercial', icon: ShoppingBag },
    { key: 'faq', to: '/faq', icon: CircleHelp },
  ],
];

export type HubKey = 'map' | 'mail' | 'square' | 'journal';
/** Les quatre grandes icônes, sous la barre du haut de chaque page. */
export const HUB: { key: HubKey; to: string; art: ArtKey }[] = [
  { key: 'map', to: '/plan', art: 'hub-map' },
  { key: 'mail', to: '/messages', art: 'hub-mail' },
  { key: 'square', to: '/place', art: 'hub-square' },
  { key: 'journal', to: '/journal', art: 'hub-journal' },
];
