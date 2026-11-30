import {
  Briefcase,
  GraduationCap,
  HandHeart,
  Hospital,
  House,
  Landmark,
  Newspaper,
  Scale,
  Ship,
  ShoppingBag,
  Users,
  Vote,
  type LucideIcon,
} from 'lucide-react';

export type PlaceKey =
  | 'home'
  | 'work'
  | 'services'
  | 'shop'
  | 'square'
  | 'bank'
  | 'university'
  | 'hospital'
  | 'press'
  | 'cityHall'
  | 'court'
  | 'docks';

export type Domain =
  'vie' | 'economie' | 'social' | 'politique' | 'justice' | 'pegre' | 'memoire' | 'famille';

/** Emplacement sur le plan : îlot (colonne, rangée) et lot A ou B dans l'îlot. */
export type Lot = { block: [number, number]; slot: 'A' | 'B' };

export type Place = {
  key: PlaceKey;
  lot: Lot;
  /** Hauteur du bâtiment, en pixels du plan. */
  height: number;
  icon: LucideIcon;
  domain: Domain;
  /** Écran du lieu ; absent tant qu'il n'est pas construit. */
  to?: string;
};

export const PLACES: Place[] = [
  {
    key: 'home',
    lot: { block: [0, 0], slot: 'A' },
    height: 56,
    icon: House,
    domain: 'vie',
    to: '/logement',
  },
  {
    key: 'work',
    lot: { block: [1, 0], slot: 'A' },
    height: 120,
    icon: Briefcase,
    domain: 'economie',
    to: '/travail',
  },
  {
    key: 'bank',
    lot: { block: [1, 0], slot: 'B' },
    height: 92,
    icon: Landmark,
    domain: 'economie',
  },
  {
    key: 'university',
    lot: { block: [2, 0], slot: 'A' },
    height: 72,
    icon: GraduationCap,
    domain: 'vie',
  },
  { key: 'hospital', lot: { block: [0, 1], slot: 'A' }, height: 84, icon: Hospital, domain: 'vie' },
  {
    key: 'square',
    lot: { block: [1, 1], slot: 'A' },
    height: 10,
    icon: Users,
    domain: 'social',
    to: '/place',
  },
  {
    key: 'press',
    lot: { block: [1, 1], slot: 'B' },
    height: 62,
    icon: Newspaper,
    domain: 'social',
  },
  {
    key: 'cityHall',
    lot: { block: [2, 1], slot: 'A' },
    height: 104,
    icon: Vote,
    domain: 'politique',
  },
  {
    key: 'shop',
    lot: { block: [0, 2], slot: 'A' },
    height: 46,
    icon: ShoppingBag,
    domain: 'economie',
    to: '/centre-commercial',
  },
  { key: 'court', lot: { block: [1, 2], slot: 'A' }, height: 88, icon: Scale, domain: 'justice' },
  {
    key: 'services',
    lot: { block: [1, 2], slot: 'B' },
    height: 52,
    icon: HandHeart,
    domain: 'social',
    to: '/services',
  },
  { key: 'docks', lot: { block: [2, 2], slot: 'A' }, height: 38, icon: Ship, domain: 'pegre' },
];

/** Classes complètes, pour que Tailwind les génère. */
export const TONES: Record<Domain, string> = {
  vie: 'bg-vie-tint text-vie-text',
  economie: 'bg-economie-tint text-economie-text',
  social: 'bg-social-tint text-social-text',
  politique: 'bg-politique-tint text-politique-text',
  justice: 'bg-justice-tint text-justice-text',
  pegre: 'bg-pegre-tint text-pegre-text',
  memoire: 'bg-memoire-tint text-memoire-text',
  famille: 'bg-famille-tint text-famille-text',
};
