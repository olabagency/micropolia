/** Pages encore ouvertes à un personnage dans le coma : la sienne, la FAQ et les paramètres. */
export const COMA_PAGES = ['/coma', '/faq', '/parametres'] as const;

export const isComaPage = (pathname: string) =>
  COMA_PAGES.some((page) => pathname === page || pathname === `${page}/`);

export type ComaOption = { key: 'leave' | 'ghost'; price: number; available: boolean };
export type ComaSummary = {
  first_name: string;
  last_name: string;
  coma_at: string;
  age: number;
  rank_key: string;
  job_key: string | null;
  balance_cents: number;
  achievements: number;
  options: ComaOption[];
};

/** Résumé d'exemple pour la page d'aperçu. */
export const SAMPLE_SUMMARY: ComaSummary = {
  first_name: 'Ines',
  last_name: 'Baffes',
  coma_at: '2150-11-26T00:00:00Z',
  age: 23,
  rank_key: 'resident',
  job_key: 'clerk',
  balance_cents: 360000,
  achievements: 2,
  options: [
    { key: 'ghost', price: 10, available: false },
    { key: 'leave', price: 2, available: false },
  ],
};
