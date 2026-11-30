import { expect, it } from 'vitest';
import { HOME_KEYS, housingErrorKey, parseHousing } from '../../src/features/housing/state';
import { fr } from '../../src/i18n/fr';

it('lit l’état du logement et nomme chaque logement', () => {
  const parsed = parseHousing({ current: 'palais', debt_cents: 0, homes: [{ key: 'palais' }] });
  expect(parsed).toMatchObject({ current: null, homes: [] });
  expect(() => parseHousing(null)).toThrow();
  expect(Object.keys(fr.housing.homes)).toEqual([...HOME_KEYS]);
  expect(housingErrorKey('permission denied')).toBe('housing.errors.unknown');
});
