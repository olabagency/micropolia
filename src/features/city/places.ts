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
  Vote,
  type LucideIcon,
} from 'lucide-react';

export type PlaceKey =
  | 'home'
  | 'work'
  | 'services'
  | 'shop'
  | 'bank'
  | 'university'
  | 'hospital'
  | 'press'
  | 'cityHall'
  | 'court'
  | 'docks';

type Domain =
  'vie' | 'economie' | 'social' | 'politique' | 'justice' | 'pegre' | 'memoire' | 'famille';

export type Place = {
  key: PlaceKey;
  /** Position sur le plan, en pourcentage de sa largeur et de sa hauteur. */
  x: number;
  y: number;
  icon: LucideIcon;
  domain: Domain;
  /** Écran du lieu ; absent tant qu'il n'est pas construit. */
  to?: string;
};

export const PLACES: Place[] = [
  { key: 'home', x: 17, y: 28, icon: House, domain: 'vie', to: '/logement' },
  { key: 'work', x: 41, y: 22, icon: Briefcase, domain: 'economie', to: '/travail' },
  { key: 'services', x: 49, y: 52, icon: HandHeart, domain: 'social', to: '/services' },
  { key: 'shop', x: 24, y: 70, icon: ShoppingBag, domain: 'economie', to: '/boutique' },
  { key: 'bank', x: 63, y: 25, icon: Landmark, domain: 'economie' },
  { key: 'university', x: 83, y: 27, icon: GraduationCap, domain: 'vie' },
  { key: 'hospital', x: 12, y: 50, icon: Hospital, domain: 'vie' },
  { key: 'press', x: 68, y: 52, icon: Newspaper, domain: 'social' },
  { key: 'cityHall', x: 86, y: 52, icon: Vote, domain: 'politique' },
  { key: 'court', x: 55, y: 74, icon: Scale, domain: 'justice' },
  { key: 'docks', x: 82, y: 86, icon: Ship, domain: 'pegre' },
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
