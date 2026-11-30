import type { NeedKey } from '../needs/state';

export const HOME_KEYS = ['dorm', 'studio', 'flat'] as const;
export type HomeKey = (typeof HOME_KEYS)[number];

export type Home = {
  key: HomeKey;
  daily_rent_cents: number;
  rest_cooldown_minutes: number;
  effects: Partial<Record<NeedKey, number>>;
};
export type HousingState = {
  current: HomeKey | null;
  unpaid_days: number | null;
  debt_cents: number;
  rest_available_at: string | null;
  homes: Home[];
};

export function parseHousing(value: unknown): HousingState {
  const source = value as Partial<HousingState> | null;
  if (!source || !Array.isArray(source.homes) || typeof source.debt_cents !== 'number') {
    throw new Error('état du logement illisible');
  }
  return {
    current: HOME_KEYS.find((key) => key === source.current) ?? null,
    unpaid_days: source.unpaid_days ?? null,
    debt_cents: source.debt_cents,
    rest_available_at: source.rest_available_at ?? null,
    homes: source.homes.filter((home) => HOME_KEYS.includes(home.key)),
  };
}

const ERRORS = [
  'not_enough_money',
  'rent_debt',
  'price_changed',
  'already_home',
  'action_cooling_down',
  'nothing_to_gain',
] as const;
export function housingErrorKey(message: string | undefined) {
  return `housing.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
