/** Déplacement et zoom du plan, en fonctions pures. Repère de l'écran en pixels. */
export type View = { x: number; y: number; k: number };
export type Size = { width: number; height: number };
export type Bounds = { minX: number; maxX: number; minY: number; maxY: number };

export const MIN_ZOOM = 0.35;
export const MAX_ZOOM = 3;
/** Part du plan qui doit rester visible dans le cadre, en pixels. */
const KEEP = 120;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** Zoome en gardant fixe le point (cx, cy) de l'écran. */
export function zoomAt(view: View, factor: number, cx: number, cy: number): View {
  const k = clamp(view.k * factor, MIN_ZOOM, MAX_ZOOM);
  const ratio = k / view.k;
  return { k, x: cx - (cx - view.x) * ratio, y: cy - (cy - view.y) * ratio };
}

/** Empêche de perdre le plan : au moins KEEP pixels restent dans le cadre. */
export function clampView(view: View, size: Size, bounds: Bounds): View {
  const keepX = Math.min(KEEP, size.width / 2);
  const keepY = Math.min(KEEP, size.height / 2);
  return {
    k: view.k,
    x: clamp(view.x, keepX - bounds.maxX * view.k, size.width - keepX - bounds.minX * view.k),
    y: clamp(view.y, keepY - bounds.maxY * view.k, size.height - keepY - bounds.minY * view.k),
  };
}

/** Vue qui montre tout le plan, avec une petite marge. */
export function fitView(size: Size, bounds: Bounds): View {
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;
  const k = clamp(Math.min(size.width / width, size.height / height) * 0.96, MIN_ZOOM, MAX_ZOOM);
  return {
    k,
    x: size.width / 2 - ((bounds.minX + bounds.maxX) / 2) * k,
    y: size.height / 2 - ((bounds.minY + bounds.maxY) / 2) * k,
  };
}

/** Vue qui place le point (wx, wy) du plan au centre du cadre. */
export function centerOn(view: View, size: Size, wx: number, wy: number, k = view.k): View {
  return { k, x: size.width / 2 - wx * k, y: size.height / 2 - wy * k };
}
