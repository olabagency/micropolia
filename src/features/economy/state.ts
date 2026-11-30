import type { NeedKey } from '../needs/state';

export const JOB_KEYS = ['courier', 'clerk', 'gardener'] as const;
export const ITEM_KEYS = ['bread', 'meal', 'coffee', 'novel'] as const;
export type JobKey = (typeof JOB_KEYS)[number];
export type ItemKey = (typeof ITEM_KEYS)[number];

type Effects = Partial<Record<NeedKey, number>>;
export type Job = {
  key: JobKey;
  daily_salary_cents: number;
  service_price_cents: number;
  min_energy: number;
  offer_hours: number;
  buyer_effects: Effects;
  provider_effects: Effects;
};
export type Item = {
  key: ItemKey;
  price_cents: number;
  on_sale: boolean;
  max_owned: number;
  owned: number;
  effects: Effects;
};
export type EconomyState = {
  balance_cents: number;
  work: {
    job: JobKey;
    available_until: string | null;
    can_change_at: string | null;
  } | null;
  jobs: Job[];
  items: Item[];
};

/** Ne garde que ce que l'app sait nommer. */
export function parseEconomy(value: unknown): EconomyState {
  const source = value as Partial<EconomyState> | null;
  if (!source || typeof source.balance_cents !== 'number' || !source.jobs || !source.items) {
    throw new Error('état économique illisible');
  }
  const work = source.work && JOB_KEYS.includes(source.work.job) ? source.work : null;
  return {
    balance_cents: source.balance_cents,
    work,
    jobs: source.jobs.filter((job) => JOB_KEYS.includes(job.key)),
    items: source.items.filter((item) => ITEM_KEYS.includes(item.key)),
  };
}

const money = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const formatMoney = (cents: number) => money.format(cents / 100);

const ERRORS = [
  'job_change_too_soon',
  'service_unavailable',
  'service_cooling_down',
  'request_already_pending',
  'request_closed',
  'client_cannot_pay',
  'need_too_low',
  'not_enough_money',
  'bag_full',
  'price_changed',
  'nothing_to_gain',
] as const;
export function economyErrorKey(message: string | undefined) {
  return `economy.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}

export type Service = {
  provider_id: string;
  first_name: string;
  last_name: string;
  avatar: unknown;
  job_key: JobKey;
  price_cents: number;
  effects: Effects;
  next_purchase_at: string | null;
};

export const isKnownService = (service: { job_key: string }) =>
  JOB_KEYS.includes(service.job_key as JobKey);
