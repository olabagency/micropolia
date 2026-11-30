import { expect, it } from 'vitest';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  centerOn,
  clampView,
  fitView,
  zoomAt,
} from '../../src/features/city/viewport';

const bounds = { minX: -500, maxX: 700, minY: -100, maxY: 600 };
const size = { width: 800, height: 500 };

it('zoome en gardant fixe le point visé', () => {
  const view = { x: 40, y: 30, k: 1 };
  const next = zoomAt(view, 2, 300, 200);
  expect(next.k).toBe(2);
  // Le point du plan sous (300, 200) y reste.
  expect((300 - view.x) / view.k).toBeCloseTo((300 - next.x) / next.k);
  expect((200 - view.y) / view.k).toBeCloseTo((200 - next.y) / next.k);
});

it('borne le zoom', () => {
  const view = { x: 0, y: 0, k: 1 };
  expect(zoomAt(view, 100, 0, 0).k).toBe(MAX_ZOOM);
  expect(zoomAt(view, 0.001, 0, 0).k).toBe(MIN_ZOOM);
});

it('empêche de perdre le plan hors du cadre', () => {
  const far = clampView({ x: 99999, y: -99999, k: 1 }, size, bounds);
  // Le bord gauche du plan reste dans le cadre, avec 120 px visibles.
  expect(far.x + bounds.minX * far.k).toBeLessThanOrEqual(size.width - 120);
  expect(far.y + bounds.maxY * far.k).toBeGreaterThanOrEqual(120);
  const inside = { x: 100, y: 100, k: 1 };
  expect(clampView(inside, size, bounds)).toEqual(inside);
});

it('montre tout le plan puis centre un point', () => {
  const fit = fitView(size, bounds);
  // Les quatre coins du plan sont visibles.
  for (const [x, y] of [
    [bounds.minX, bounds.minY],
    [bounds.maxX, bounds.maxY],
  ] as const) {
    expect(fit.x + x * fit.k).toBeGreaterThanOrEqual(0);
    expect(fit.x + x * fit.k).toBeLessThanOrEqual(size.width);
    expect(fit.y + y * fit.k).toBeGreaterThanOrEqual(0);
    expect(fit.y + y * fit.k).toBeLessThanOrEqual(size.height);
  }
  const centred = centerOn(fit, size, 120, 80, 1.5);
  expect(centred.x + 120 * 1.5).toBeCloseTo(size.width / 2);
  expect(centred.y + 80 * 1.5).toBeCloseTo(size.height / 2);
});
