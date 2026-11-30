import { expect, it } from 'vitest';
import { PLACES } from '../../src/features/city/places';
import { fr } from '../../src/i18n/fr';

it('nomme chaque lieu, le place sur le plan et n’ouvre que des écrans existants', () => {
  expect(PLACES.map((p) => p.key).sort()).toEqual(Object.keys(fr.city.places).sort());
  for (const place of PLACES) {
    expect(place.x).toBeGreaterThan(5);
    expect(place.x).toBeLessThan(95);
    expect(place.y).toBeGreaterThan(5);
    expect(place.y).toBeLessThan(95);
  }
  expect(PLACES.flatMap((p) => p.to ?? [])).toEqual([
    '/logement',
    '/travail',
    '/services',
    '/boutique',
  ]);
});
