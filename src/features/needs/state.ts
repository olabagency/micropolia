export const NEED_KEYS = ['energy', 'satiety', 'hygiene', 'morale', 'health'] as const;
export const ACTION_KEYS = ['nap', 'wash', 'walk'] as const;

export type NeedKey = (typeof NEED_KEYS)[number];
export type ActionKey = (typeof ACTION_KEYS)[number];

export type Need = { key: NeedKey; value: number; low: boolean };
export type Action = {
  key: ActionKey;
  effects: Partial<Record<NeedKey, number>>;
  /** Date de fin du délai, ou null si l'action est disponible. */
  available_at: string | null;
  /** Besoin trop bas pour l'action, ou null. */
  blocked_by: NeedKey | null;
};
export type CharacterState = { needs: Need[]; actions: Action[] };

/** Ne garde que ce que l'app sait afficher : un réglage plus récent ne la casse pas. */
export function parseState(value: unknown): CharacterState {
  const source = value as Partial<CharacterState> | null;
  if (!source || !Array.isArray(source.needs) || !Array.isArray(source.actions)) {
    throw new Error('état du personnage illisible');
  }
  return {
    needs: source.needs.filter((need) => NEED_KEYS.includes(need.key)),
    actions: source.actions.filter((action) => ACTION_KEYS.includes(action.key)),
  };
}

/** Minutes restantes, arrondies au-dessus. */
export function minutesLeft(availableAt: string, now: number): number {
  return Math.max(0, Math.ceil((Date.parse(availableAt) - now) / 60_000));
}

const ERRORS = ['action_cooling_down', 'need_too_low', 'nothing_to_gain'] as const;

export function actionErrorKey(message: string | undefined) {
  return `needs.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
