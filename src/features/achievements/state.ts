/** Médailles, dans l'ordre de la base (`achievements`). */
export const ACHIEVEMENTS = [
  'first_steps',
  'saver',
  'wealthy',
  'tycoon',
  'hard_worker',
  'veteran',
  'merchant',
  'settled',
  'friendly',
  'popular',
  'chronicler',
  'commentator',
] as const;
export type AchievementKey = (typeof ACHIEVEMENTS)[number];

export const TIERS = ['bronze', 'silver', 'gold'] as const;
export type Tier = (typeof TIERS)[number];

/** Médailles dont la mesure est une somme d'argent, en centimes. */
export const MONEY_ACHIEVEMENTS: readonly AchievementKey[] = ['saver', 'wealthy', 'tycoon'];

export type Medal = {
  key: AchievementKey;
  tier: Tier;
  target: number;
  /** Valeur actuelle, plafonnée à la cible. */
  value: number;
  unlocked_at: string | null;
};
export type AchievementsState = { unlocked: number; total: number; achievements: Medal[] };

export const isAchievement = (value: string): value is AchievementKey =>
  ACHIEVEMENTS.includes(value as AchievementKey);

/** Avancée vers la cible, de 0 à 100. */
export const medalPercent = (medal: Pick<Medal, 'value' | 'target'>) =>
  medal.target <= 0
    ? 0
    : Math.max(0, Math.min(100, Math.round((medal.value / medal.target) * 100)));
