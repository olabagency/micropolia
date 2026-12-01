import { describe, expect, it } from 'vitest';
import { ICONS, INTERACTIONS, isInteraction } from '../../src/features/interactions/catalog';
import {
  describeEntry,
  type JournalEntry,
  type Translate,
} from '../../src/features/journal/describe';
import { fr } from '../../src/i18n/fr';

describe('catalogue des gestes', () => {
  it('a un glyphe et tous ses textes pour chaque geste', () => {
    expect(Object.keys(fr.interactions.types).sort()).toEqual([...INTERACTIONS].sort());
    for (const key of INTERACTIONS) {
      expect(ICONS[key]).toBeDefined();
      const texts = fr.interactions.types[key];
      expect(texts.name).not.toBe('');
      expect(texts.received).toContain('{{other}}');
      expect(texts.sent).toContain('{{other}}');
    }
  });

  it('reconnaît les gestes connus seulement', () => {
    expect(isInteraction('hug')).toBe(true);
    expect(isInteraction('slap')).toBe(false);
  });
});

describe('gestes dans le journal', () => {
  const t: Translate = (key, values) => (values ? `${key}|${JSON.stringify(values)}` : key);
  const entry = (type: string, other: string | null): JournalEntry => ({
    id: 1,
    type,
    category: 'social',
    data: { interaction: 'kiss' },
    other_id: 'x',
    other_name: other,
    occurred_at: '2150-12-01T10:00:00Z',
  });

  it('compose les phrases reçue et envoyée avec le nom de l’autre', () => {
    expect(describeEntry(entry('interaction_received', 'Noa Martin'), t)).toBe(
      'interactions.types.kiss.received|{"other":"Noa Martin"}',
    );
    expect(describeEntry(entry('interaction_sent', null), t)).toBe(
      'interactions.types.kiss.sent|{"other":"journal.someone"}',
    );
  });
});
