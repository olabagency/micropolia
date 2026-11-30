/** Choix prédéfinis, identiques à `profile_banners` et `profile_moods` en base. */
export const BANNERS = ['dawn', 'harbor', 'garden', 'neon', 'dune'] as const;
export const MOODS = ['calm', 'happy', 'busy', 'dreamy', 'proud'] as const;
export type Banner = (typeof BANNERS)[number];
export type Mood = (typeof MOODS)[number];

/** Dégradés décoratifs : aucun texte n'est posé dessus. */
export const BANNER_COLORS: Record<Banner, [string, string]> = {
  dawn: ['#f7b2a0', '#7b6cf0'],
  harbor: ['#7ec8f5', '#2a4a8f'],
  garden: ['#a6e3a1', '#2f7d5b'],
  neon: ['#ff6fd8', '#3813c2'],
  dune: ['#f6d58e', '#c4713b'],
};

export const isBanner = (value: unknown): value is Banner => BANNERS.includes(value as Banner);
export const isMood = (value: unknown): value is Mood => MOODS.includes(value as Mood);

export const BIO_MAX = 500;
export const COMMENT_MAX = 300;
