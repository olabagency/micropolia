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
  /** Écran du lieu. */
  to: string;
  /** `open` : le lieu a déjà une vraie fonction. `preview` : page d'attente, fonction à venir. */
  status: 'open' | 'preview';
  /** Ce que le lieu proposera, d'après la roadmap (textes dans `placePages.<lieu>.features`). */
  features: string[];
};

export const PLACES: Place[] = [
  {
    key: 'home',
    lot: { block: [0, 0], slot: 'A' },
    height: 56,
    icon: House,
    domain: 'vie',
    to: '/logement',
    status: 'open',
    features: [],
  },
  {
    key: 'work',
    lot: { block: [1, 0], slot: 'A' },
    height: 120,
    icon: Briefcase,
    domain: 'economie',
    to: '/travail',
    status: 'open',
    features: [],
  },
  {
    key: 'bank',
    lot: { block: [1, 0], slot: 'B' },
    height: 92,
    icon: Landmark,
    domain: 'economie',
    to: '/banque',
    status: 'open',
    features: ['savings', 'loans'],
  },
  {
    key: 'university',
    lot: { block: [2, 0], slot: 'A' },
    height: 72,
    icon: GraduationCap,
    domain: 'vie',
    to: '/universite',
    status: 'preview',
    features: ['studies', 'diplomas', 'careers'],
  },
  {
    key: 'hospital',
    lot: { block: [0, 1], slot: 'A' },
    height: 84,
    icon: Hospital,
    domain: 'vie',
    to: '/hopital',
    status: 'open',
    features: ['care'],
  },
  {
    key: 'square',
    lot: { block: [1, 1], slot: 'A' },
    height: 10,
    icon: Users,
    domain: 'social',
    to: '/place',
    status: 'open',
    features: [],
  },
  {
    key: 'press',
    lot: { block: [1, 1], slot: 'B' },
    height: 62,
    icon: Newspaper,
    domain: 'social',
    to: '/presse',
    status: 'preview',
    features: ['paper', 'articles', 'reply'],
  },
  {
    key: 'cityHall',
    lot: { block: [2, 1], slot: 'A' },
    height: 104,
    icon: Vote,
    domain: 'politique',
    to: '/mairie',
    status: 'preview',
    features: ['elections', 'laws'],
  },
  {
    key: 'shop',
    lot: { block: [0, 2], slot: 'A' },
    height: 46,
    icon: ShoppingBag,
    domain: 'economie',
    to: '/centre-commercial',
    status: 'open',
    features: [],
  },
  {
    key: 'court',
    lot: { block: [1, 2], slot: 'A' },
    height: 88,
    icon: Scale,
    domain: 'justice',
    to: '/justice',
    status: 'preview',
    features: ['complaints', 'trial', 'sentences'],
  },
  {
    key: 'services',
    lot: { block: [1, 2], slot: 'B' },
    height: 52,
    icon: HandHeart,
    domain: 'social',
    to: '/services',
    status: 'open',
    features: [],
  },
  {
    key: 'docks',
    lot: { block: [2, 2], slot: 'A' },
    height: 38,
    icon: Ship,
    domain: 'pegre',
    to: '/docks',
    status: 'preview',
    features: ['factions', 'illicit', 'territories'],
  },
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
