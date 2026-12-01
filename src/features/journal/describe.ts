import { formatMoney } from '../economy/state';

export const CATEGORIES = ['life', 'money', 'social', 'notes'] as const;
export type Category = (typeof CATEGORIES)[number];

export const ENTRY_TYPES = [
  'born',
  'job_taken',
  'moved_in',
  'moved_out',
  'objective',
  'level_up',
  'salary',
  'purchase',
  'rent',
  'service_sold',
  'service_bought',
  'profile_published',
  'comment_received',
  'comment_approved',
  'achievement',
  'image_approved',
  'image_rejected',
  'interaction_received',
  'interaction_sent',
  'note',
] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export type JournalEntry = {
  id: number;
  type: string;
  category: string;
  data: unknown;
  other_id: string | null;
  other_name: string | null;
  occurred_at: string;
};

export type Translate = (key: string, values?: Record<string, string | number>) => string;

const isType = (value: string): value is EntryType => ENTRY_TYPES.includes(value as EntryType);
const text = (data: unknown, key: string) => {
  const value = (data as Record<string, unknown> | null)?.[key];
  return typeof value === 'string' ? value : '';
};
const amount = (data: unknown) => {
  const value = (data as Record<string, unknown> | null)?.amount;
  return typeof value === 'number' ? value : 0;
};

/**
 * Phrase d'une entrée. Le journal ne garde que des faits : le texte se compose ici.
 * Un type inconnu (ajouté plus tard côté serveur) s'affiche sans casser la page.
 */
export function describeEntry(entry: JournalEntry, t: Translate): string {
  if (!isType(entry.type)) return t('journal.events.unknown');
  const other = entry.other_name ?? t('journal.someone');
  const d = entry.data;
  switch (entry.type) {
    case 'note':
      return text(d, 'body');
    case 'job_taken':
      return t('journal.events.job_taken', { job: t(`work.jobs.${text(d, 'job')}.name`) });
    case 'moved_in':
    case 'moved_out':
      return t(`journal.events.${entry.type}`, {
        housing: t(`housing.homes.${text(d, 'housing')}.name`),
      });
    case 'objective':
      return t('journal.events.objective', {
        objective: t(`citizenship.objectives.${text(d, 'objective')}.title`),
      });
    case 'image_approved':
    case 'image_rejected':
      return t(`journal.events.${entry.type}`);
    case 'achievement':
      return t('journal.events.achievement', {
        achievement: t(`achievements.items.${text(d, 'achievement')}.name`),
      });
    case 'level_up':
      return t('journal.events.level_up', { level: t(`citizenship.levels.${text(d, 'level')}`) });
    case 'salary':
    case 'purchase':
    case 'rent':
      return t(`journal.events.${entry.type}`, { amount: formatMoney(amount(d)) });
    case 'service_sold':
    case 'service_bought':
      return t(`journal.events.${entry.type}`, {
        other,
        service: t(`services.offers.${text(d, 'job')}`),
        amount: formatMoney(amount(d)),
      });
    case 'interaction_received':
    case 'interaction_sent':
      return t(
        `interactions.types.${text(d, 'interaction')}.${entry.type === 'interaction_sent' ? 'sent' : 'received'}`,
        {
          other,
        },
      );
    case 'comment_received':
    case 'comment_approved':
      return t(`journal.events.${entry.type}`, { other });
    default:
      return t(`journal.events.${entry.type}`);
  }
}

export const isCategory = (value: string): value is Category =>
  CATEGORIES.includes(value as Category);

export type Summary = {
  total: number;
  life: number;
  money: number;
  social: number;
  notes: number;
  first_at: string | null;
};

/** Regroupe les entrées par jour, en gardant leur ordre (du plus récent au plus ancien). */
export function groupByDay(
  entries: JournalEntry[],
  dayOf: (iso: string) => string,
): { day: string; entries: JournalEntry[] }[] {
  const groups: { day: string; entries: JournalEntry[] }[] = [];
  for (const entry of entries) {
    const day = dayOf(entry.occurred_at);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}
