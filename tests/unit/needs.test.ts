import { describe, expect, it } from 'vitest';
import {
  ACTION_KEYS,
  actionErrorKey,
  minutesLeft,
  NEED_KEYS,
  parseState,
} from '../../src/features/needs/state';
import { fr } from '../../src/i18n/fr';

describe('besoins, côté app', () => {
  it('ignore ce qu’elle ne sait pas afficher et refuse un état illisible', () => {
    const parsed = parseState({
      needs: [{ key: 'energy', value: 5, low: true }, { key: 'soif' }],
      actions: [{ key: 'voler' }],
    });
    expect(parsed.needs).toHaveLength(1);
    expect(parsed.actions).toEqual([]);
    expect(() => parseState(null)).toThrow();
  });

  it('compte les minutes restantes', () => {
    const now = Date.parse('2026-01-01T00:00:00Z');
    expect(minutesLeft('2026-01-01T00:00:01Z', now)).toBe(1);
    expect(minutesLeft('2026-01-01T02:00:00Z', now)).toBe(120);
    expect(minutesLeft('2025-01-01T00:00:00Z', now)).toBe(0);
  });

  it('a un libellé pour chaque besoin et chaque action', () => {
    expect(Object.keys(fr.needs.names)).toEqual([...NEED_KEYS]);
    expect(Object.keys(fr.needs.actions)).toEqual([...ACTION_KEYS]);
    expect(actionErrorKey('permission denied')).toBe('needs.errors.unknown');
  });
});
