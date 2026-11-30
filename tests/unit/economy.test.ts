import { describe, expect, it } from 'vitest';
import {
  economyErrorKey,
  formatMoney,
  ITEM_KEYS,
  JOB_KEYS,
  parseEconomy,
} from '../../src/features/economy/state';
import { fr } from '../../src/i18n/fr';
import { formatCityDate } from '../../src/lib/cityDate';

describe('argent, côté app', () => {
  it('affiche des euros et masque les erreurs inconnues', () => {
    expect(formatMoney(5000).replace(/\s/g, ' ')).toBe('50,00 €');
    expect(economyErrorKey('permission denied')).toBe('economy.errors.unknown');
  });

  it('ignore les métiers et objets qu’elle ne sait pas nommer', () => {
    const parsed = parseEconomy({
      balance_cents: 1,
      work: { job: 'maire', available_until: null, can_change_at: null },
      jobs: [{ key: 'maire' }],
      items: [{ key: 'bread' }],
    });
    expect(parsed).toMatchObject({ work: null, jobs: [], items: [{ key: 'bread' }] });
    expect(() => parseEconomy(null)).toThrow();
  });

  it('a un libellé pour chaque métier et chaque objet', () => {
    expect(Object.keys(fr.work.jobs)).toEqual([...JOB_KEYS]);
    expect(Object.keys(fr.services.offers)).toEqual([...JOB_KEYS]);
    expect(Object.keys(fr.shop.items)).toEqual([...ITEM_KEYS]);
  });
});

describe('date de la cité', () => {
  it('garde l’année 2150, quelle que soit l’année réelle', () => {
    for (const year of [2026, 2031]) {
      const text = formatCityDate(new Date(year, 10, 30, 9, 40));
      expect(text).toContain('30 novembre 2150');
      expect(text).toContain('09:40');
      expect(text).not.toContain(String(year));
    }
  });
});
