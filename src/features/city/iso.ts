import { PLACES, type Domain, type PlaceKey } from './places';

/** Vue isométrique 2:1 : une case de 1 × 1 mesure 2·S de large et S de haut à l'écran. */
export const S = 40;
export const COLS = 19;
export const ROWS = 13;
/** Épaisseur du socle de l'île. */
export const SLAB = 18;

export type Point = { x: number; y: number };

export const project = (u: number, v: number, z = 0): Point => ({
  x: (u - v) * S,
  y: ((u + v) * S) / 2 - z,
});

export const points = (list: [number, number, number?][]) =>
  list
    .map(([u, v, z]) => {
      const p = project(u, v, z ?? 0);
      return `${p.x},${p.y}`;
    })
    .join(' ');

/** Rues : une colonne sur six et une rangée sur quatre. Le reste forme des îlots de 5 × 3. */
export const ROAD_COLS = [0, 6, 12, 18];
export const ROAD_ROWS = [0, 4, 8, 12];
const BLOCK_COLS = 3;
const BLOCK_ROWS = 3;

export type Box = {
  id: string;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  height: number;
  /** Absent pour un bâtiment ordinaire. */
  place?: PlaceKey;
  domain?: Domain;
};
export type Tree = { id: string; u: number; v: number; size: number };

/** Nombre pseudo-aléatoire stable : le plan est le même à chaque ouverture. */
function hash(...values: number[]): number {
  let h = 2166136261;
  for (const value of values) h = Math.imul(h ^ (value + 0x9e3779b9), 16777619) >>> 0;
  return h;
}

const MARGIN = 0.12;
const lotBounds = (bu: number, bv: number, slot: 'A' | 'B') => {
  const u0 = 1 + bu * 6 + (slot === 'A' ? 0 : 3);
  const v0 = 1 + bv * 4;
  return { u0: u0 + MARGIN, v0: v0 + MARGIN, u1: u0 + 2 - MARGIN, v1: v0 + 2 - MARGIN };
};

/** Îlot réservé au parc : pas de bâtiment, des arbres. */
const PARK = { block: [0, 0] as [number, number], slot: 'B' as const };

export type Scene = { boxes: Box[]; trees: Tree[]; blocks: Box[] };

export function buildScene(): Scene {
  const boxes: Box[] = [];
  const trees: Tree[] = [];
  const blocks: Box[] = [];
  for (let bu = 0; bu < BLOCK_COLS; bu++) {
    for (let bv = 0; bv < BLOCK_ROWS; bv++) {
      const u0 = 1 + bu * 6;
      const v0 = 1 + bv * 4;
      blocks.push({ id: `block-${bu}-${bv}`, u0, v0, u1: u0 + 5, v1: v0 + 3, height: 0 });
      for (const slot of ['A', 'B'] as const) {
        const place = PLACES.find(
          (p) => p.lot.block[0] === bu && p.lot.block[1] === bv && p.lot.slot === slot,
        );
        const bounds = lotBounds(bu, bv, slot);
        if (place) {
          boxes.push({
            id: place.key,
            ...bounds,
            height: place.height,
            place: place.key,
            domain: place.domain,
          });
        } else if (bu === PARK.block[0] && bv === PARK.block[1] && slot === PARK.slot) {
          for (let i = 0; i < 6; i++) {
            const h = hash(bu, bv, i);
            trees.push({
              id: `park-${i}`,
              u: bounds.u0 + 0.3 + ((h % 100) / 100) * (bounds.u1 - bounds.u0 - 0.6),
              v: bounds.v0 + 0.3 + (((h >> 8) % 100) / 100) * (bounds.v1 - bounds.v0 - 0.6),
              size: 9 + (h % 5),
            });
          }
        } else {
          const h = hash(bu, bv, slot === 'A' ? 1 : 2);
          const compact = h % 3 === 0;
          boxes.push({
            id: `lot-${bu}-${bv}-${slot}`,
            u0: bounds.u0,
            v0: bounds.v0,
            u1: bounds.u1 - (compact ? 0.5 : 0),
            v1: bounds.v1 - (compact ? 0.4 : 0),
            height: 24 + (h % 44),
          });
        }
      }
      // Un arbre dans la rangée libre de chaque îlot.
      const h = hash(bu, bv, 9);
      trees.push({ id: `row-${bu}-${bv}`, u: u0 + 1 + (h % 3), v: v0 + 2.55, size: 8 });
    }
  }
  return { boxes, trees, blocks };
}

/** Ordre de dessin : du fond vers l'avant. */
export const depth = (box: { u0: number; v0: number; u1: number; v1: number }) =>
  box.u0 + box.u1 + box.v0 + box.v1;

/** Cadre du plan dans son propre repère, avec les socles et les plus hauts bâtiments. */
export function worldBounds() {
  const left = project(0, ROWS).x;
  const right = project(COLS, 0).x;
  const top = project(0, 0).y - 140;
  const bottom = project(COLS, ROWS).y + SLAB;
  return { minX: left, maxX: right, minY: top, maxY: bottom };
}

export function placeAnchor(key: PlaceKey): Point {
  const box = buildScene().boxes.find((b) => b.place === key);
  if (!box) throw new Error(`Lieu inconnu : ${key}`);
  return project((box.u0 + box.u1) / 2, (box.v0 + box.v1) / 2, box.height);
}
