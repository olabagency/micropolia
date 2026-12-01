import { expect, it } from 'vitest';
import { COLS, ROWS, buildScene, depth, project, worldBounds } from '../../src/features/city/iso';
import { PLACES } from '../../src/features/city/places';
import { fr } from '../../src/i18n/fr';

it('nomme et décrit chaque lieu, et n’ouvre que des écrans existants', () => {
  const keys = PLACES.map((p) => p.key).sort();
  expect(keys).toEqual(Object.keys(fr.city.places).sort());
  expect(keys).toEqual(Object.keys(fr.city.descriptions).sort());
  // Chaque lieu a sa page, et chaque page annonce ce qui est prévu.
  expect(new Set(PLACES.map((p) => p.to)).size).toBe(PLACES.length);
  for (const place of PLACES.filter((p) => p.status === 'preview')) {
    expect(place.features.length).toBeGreaterThan(0);
    for (const feature of place.features) {
      const texts = (
        fr.placePages as unknown as Record<string, { features: Record<string, unknown> }>
      )[place.key]!.features;
      expect(texts[feature]).toBeDefined();
    }
  }
});

it('place chaque lieu dans un lot distinct de l’un des neuf îlots', () => {
  const lots = PLACES.map((p) => `${p.lot.block.join('-')}-${p.lot.slot}`);
  expect(new Set(lots).size).toBe(PLACES.length);
  for (const { lot } of PLACES) {
    expect(lot.block[0]).toBeGreaterThanOrEqual(0);
    expect(lot.block[0]).toBeLessThan(3);
    expect(lot.block[1]).toBeGreaterThanOrEqual(0);
    expect(lot.block[1]).toBeLessThan(3);
  }
});

it('construit une scène stable, sans bâtiment hors de l’île ni sur une rue', () => {
  const first = buildScene();
  expect(buildScene()).toEqual(first);
  expect(first.boxes.filter((b) => b.place)).toHaveLength(PLACES.length);
  for (const box of first.boxes) {
    expect(box.u0).toBeGreaterThan(0);
    expect(box.v0).toBeGreaterThan(0);
    expect(box.u1).toBeLessThan(COLS);
    expect(box.v1).toBeLessThan(ROWS);
    // Les rues occupent les colonnes 0, 6, 12, 18 et les rangées 0, 4, 8, 12.
    for (const u of [0, 6, 12, 18]) expect(box.u0 >= u + 1 || box.u1 <= u).toBe(true);
    for (const v of [0, 4, 8, 12]) expect(box.v0 >= v + 1 || box.v1 <= v).toBe(true);
  }
});

it('ne fait jamais passer un bâtiment devant un autre qui le cache', () => {
  const boxes = buildScene().boxes;
  for (const a of boxes) {
    for (const b of boxes) {
      // Si a est entièrement derrière b sur un axe, a doit être dessiné avant.
      if (a !== b && a.u1 <= b.u0 && a.v1 <= b.v0) expect(depth(a)).toBeLessThan(depth(b));
    }
  }
});

it('projette en isométrie 2:1 et borne le plan', () => {
  expect(project(0, 0)).toEqual({ x: 0, y: 0 });
  expect(project(1, 0)).toEqual({ x: 40, y: 20 });
  expect(project(0, 1, 10)).toEqual({ x: -40, y: 10 });
  const bounds = worldBounds();
  expect(bounds.minX).toBeLessThan(0);
  expect(bounds.maxX).toBeGreaterThan(0);
  expect(bounds.maxY).toBeGreaterThan(bounds.minY);
});
