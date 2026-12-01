import { describe, expect, it } from 'vitest';
import { HUB, MENU_GROUPS } from '../../src/components/shell/menu';
import { ACHIEVEMENTS, medalPercent } from '../../src/features/achievements/state';
import { FAQ_KEYS } from '../../src/pages/FaqPage';
import { fr } from '../../src/i18n/fr';

describe('menu et icônes', () => {
  const items = MENU_GROUPS.flat();

  it('range le menu en trois groupes, sans page en double', () => {
    expect(MENU_GROUPS).toHaveLength(3);
    expect(new Set(items.map((i) => i.to)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.key)).size).toBe(items.length);
  });

  it('a un libellé français pour chaque entrée du menu et de la rangée d’icônes', () => {
    for (const { key } of items) expect(Object.keys(fr.menu.items)).toContain(key);
    expect(HUB.map((h) => h.key).sort()).toEqual(
      Object.keys(fr.hub)
        .filter((k) => k !== 'label')
        .sort(),
    );
  });

  it('garde les quatre grandes icônes demandées', () => {
    expect(HUB.map((h) => h.to)).toEqual(['/plan', '/messages', '/place', '/journal']);
  });
});

describe('FAQ', () => {
  it('a une question et une réponse pour chaque clé, sans doublon', () => {
    expect(new Set(FAQ_KEYS).size).toBe(FAQ_KEYS.length);
    expect(Object.keys(fr.faq.items).sort()).toEqual([...FAQ_KEYS].sort());
    for (const key of FAQ_KEYS) {
      const item = fr.faq.items[key];
      expect(item.q.endsWith('?')).toBe(true);
      expect(item.a.length).toBeGreaterThan(40);
    }
  });
});

describe('succès', () => {
  it('a un nom et une consigne pour chaque médaille', () => {
    expect(Object.keys(fr.achievements.items).sort()).toEqual([...ACHIEVEMENTS].sort());
    for (const key of ACHIEVEMENTS) {
      expect(fr.achievements.items[key].name).not.toBe('');
      expect(fr.achievements.items[key].how.endsWith('.')).toBe(true);
    }
  });

  it('calcule la progression vers la cible, bornée de 0 à 100', () => {
    expect(medalPercent({ value: 0, target: 7 })).toBe(0);
    expect(medalPercent({ value: 5000, target: 10000 })).toBe(50);
    expect(medalPercent({ value: 99, target: 10 })).toBe(100);
    expect(medalPercent({ value: 1, target: 0 })).toBe(0);
  });
});
