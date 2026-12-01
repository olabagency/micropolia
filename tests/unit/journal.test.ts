import { describe, expect, it } from 'vitest';
import {
  ENTRY_TYPES,
  describeEntry,
  groupByDay,
  type JournalEntry,
  type Translate,
} from '../../src/features/journal/describe';
import { fr } from '../../src/i18n/fr';

const entry = (over: Partial<JournalEntry>): JournalEntry => ({
  id: 1,
  type: 'note',
  category: 'notes',
  data: {},
  other_id: null,
  other_name: null,
  occurred_at: '2150-12-01T08:00:00Z',
  ...over,
});
// Traducteur de test : renvoie la clé et ses valeurs, pour vérifier la composition.
const t: Translate = (key, values) => (values ? `${key}|${JSON.stringify(values)}` : key);

describe('phrases du journal', () => {
  it('compose chaque type d’événement avec les bonnes valeurs', () => {
    expect(describeEntry(entry({ type: 'note', data: { body: 'Mon texte' } }), t)).toBe(
      'Mon texte',
    );
    expect(describeEntry(entry({ type: 'job_taken', data: { job: 'clerk' } }), t)).toBe(
      'journal.events.job_taken|{"job":"work.jobs.clerk.name"}',
    );
    expect(describeEntry(entry({ type: 'salary', data: { amount: 2000 } }), t)).toContain(
      '"amount":"20',
    );
    expect(
      describeEntry(
        entry({
          type: 'service_sold',
          data: { job: 'clerk', amount: 500 },
          other_name: 'Noa Martin',
        }),
        t,
      ),
    ).toContain('"other":"Noa Martin"');
  });

  it('remplace un joueur devenu invisible par « Un citoyen »', () => {
    expect(describeEntry(entry({ type: 'comment_received', other_name: null }), t)).toContain(
      '"other":"journal.someone"',
    );
  });

  it('ne casse pas sur un type inconnu', () => {
    expect(describeEntry(entry({ type: 'nouveau_type' }), t)).toBe('journal.events.unknown');
  });

  it('a un texte français pour chaque type connu', () => {
    for (const type of ENTRY_TYPES) {
      expect(Object.keys(fr.journal.events)).toContain(type);
    }
  });
});

describe('regroupement par jour', () => {
  it('garde l’ordre et ne regroupe que les jours qui se suivent', () => {
    const day = (iso: string) => iso.slice(0, 10);
    const list = [
      entry({ id: 4, occurred_at: '2150-12-02T10:00:00Z' }),
      entry({ id: 3, occurred_at: '2150-12-02T09:00:00Z' }),
      entry({ id: 2, occurred_at: '2150-12-01T22:00:00Z' }),
      entry({ id: 1, occurred_at: '2150-12-01T08:00:00Z' }),
    ];
    const groups = groupByDay(list, day);
    expect(groups.map((g) => g.day)).toEqual(['2150-12-02', '2150-12-01']);
    expect(groups.map((g) => g.entries.map((e) => e.id))).toEqual([
      [4, 3],
      [2, 1],
    ]);
    expect(groupByDay([], day)).toEqual([]);
  });
});
