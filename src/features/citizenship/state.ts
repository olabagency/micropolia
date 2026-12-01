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

/** Ce que le joueur a déjà vu fêter, gardé dans son navigateur. */
export type Seen = { done: string[]; level: LevelKey };

export type Progress = {
  /** Objectifs accomplis depuis la dernière visite. */
  objectives: ObjectiveKey[];
  /** Nouveau rang, s'il y en a un. */
  level: LevelKey | null;
  /** Ce qu'il faut garder en mémoire après avoir fêté. */
  seen: Seen;
};

/**
 * Compare l'état du serveur à ce que le joueur a déjà vu. Sans souvenir (première visite,
 * navigateur neuf), rien n'est fêté : on ne célèbre que ce qui arrive sous ses yeux.
 */
export function diffProgress(seen: Seen | null, state: CitizenshipState): Progress {
  const done = state.objectives.filter((o) => o.completed_at).map((o) => o.key);
  const next: Seen = { done, level: state.level_key };
  if (!seen) return { objectives: [], level: null, seen: next };
  const before = new Set(seen.done);
  const rose = LEVELS.indexOf(state.level_key) > LEVELS.indexOf(seen.level);
  return {
    objectives: done.filter((key) => !before.has(key)),
    level: rose ? state.level_key : null,
    seen: next,
  };
}

const storageKey = (characterId: string) => `micropolia.seen.${characterId}`;

export function readSeen(characterId: string): Seen | null {
  try {
    const value = JSON.parse(
      localStorage.getItem(storageKey(characterId)) ?? 'null',
    ) as Seen | null;
    return value && Array.isArray(value.done) && isLevel(value.level) ? value : null;
  } catch {
    return null; // stockage indisponible : on ne fête rien plutôt que de tout refêter
  }
}

export function writeSeen(characterId: string, seen: Seen) {
  try {
    localStorage.setItem(storageKey(characterId), JSON.stringify(seen));
  } catch {
    // Sans stockage, la prochaine visite repartira d'un état neuf.
  }
}
