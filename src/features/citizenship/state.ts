/** Objectifs d'onboarding, dans l'ordre de la base (`objectives`). */
export const OBJECTIVES = ['job', 'earn', 'housing', 'shop', 'sale', 'profile', 'comment'] as const;
export type ObjectiveKey = (typeof OBJECTIVES)[number];

export const LEVELS = ['newcomer', 'resident', 'citizen', 'notable'] as const;
export type LevelKey = (typeof LEVELS)[number];

export type CitizenshipState = {
  points: number;
  total_points: number;
  level: number;
  level_key: LevelKey;
  next_level_key: LevelKey | null;
  next_min_points: number | null;
  objectives: { key: ObjectiveKey; points: number; completed_at: string | null }[];
};

/** Écran où l'on accomplit chaque objectif. */
export const OBJECTIVE_LINKS: Record<ObjectiveKey, string> = {
  job: '/travail',
  earn: '/travail',
  housing: '/logement',
  shop: '/centre-commercial',
  sale: '/travail',
  profile: '/profil',
  comment: '/place',
};

export const isLevel = (value: unknown): value is LevelKey => LEVELS.includes(value as LevelKey);

/** Part de l'objectif final atteinte, de 0 à 100. */
export const percent = (state: Pick<CitizenshipState, 'points' | 'total_points'>) =>
  state.total_points === 0 ? 0 : Math.round((state.points / state.total_points) * 100);

export const remaining = (state: CitizenshipState) =>
  state.objectives.filter((objective) => !objective.completed_at);
