import { memo } from 'react';
import {
  COLS,
  ROAD_COLS,
  ROAD_ROWS,
  ROWS,
  SLAB,
  buildScene,
  depth,
  points,
  project,
  type Box,
} from './iso';

const SCENE = buildScene();

/** Fond et bâtiments, dans l'ordre de dessin. Statique : il ne dépend que du lieu choisi. */
type Props = { selected: string | null; onSelect: (key: string) => void };

const FACE = {
  top: 'color-mix(in srgb, var(--field-line) 10%, var(--card))',
  left: 'color-mix(in srgb, var(--field-line) 30%, var(--card))',
  right: 'color-mix(in srgb, var(--field-line) 46%, var(--card))',
};
const EDGE = 'color-mix(in srgb, var(--field-line) 55%, transparent)';

function faces(box: Box) {
  if (!box.domain) return FACE;
  const d = box.domain;
  return {
    top: `var(--${d}-tint)`,
    left: `color-mix(in srgb, var(--${d}-strong) 55%, var(--${d}-tint))`,
    right: `color-mix(in srgb, var(--${d}-strong) 78%, var(--${d}-tint))`,
  };
}

/** Fenêtres d'une façade, en un seul tracé. */
function windows(box: Box, face: 'left' | 'right'): string {
  const along = face === 'right' ? box.v1 - box.v0 : box.u1 - box.u0;
  const columns = Math.max(1, Math.floor(along / 0.5));
  const step = along / columns;
  const rows = Math.min(8, Math.floor((box.height - 14) / 17));
  let d = '';
  for (let row = 0; row < rows; row++) {
    const z = 10 + row * 17;
    for (let column = 0; column < columns; column++) {
      const a = (column + 0.28) * step;
      const b = (column + 0.72) * step;
      const corners: [number, number, number][] =
        face === 'right'
          ? [
              [box.u1, box.v0 + a, z],
              [box.u1, box.v0 + b, z],
              [box.u1, box.v0 + b, z + 9],
              [box.u1, box.v0 + a, z + 9],
            ]
          : [
              [box.u0 + a, box.v1, z],
              [box.u0 + b, box.v1, z],
              [box.u0 + b, box.v1, z + 9],
              [box.u0 + a, box.v1, z + 9],
            ];
      d +=
        corners
          .map(([u, v, h], i) => {
            const p = project(u, v, h);
            return `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`;
          })
          .join('') + 'Z';
    }
  }
  return d;
}

function Building({
  box,
  selected,
  onSelect,
}: { box: Box; selected: boolean } & Pick<Props, 'onSelect'>) {
  const colors = faces(box);
  const { u0, v0, u1, v1, height: h } = box;
  const place = box.place;
  const roofInset = 0.16;
  const centre = project((u0 + u1) / 2, (v0 + v1) / 2, h);
  return (
    <g
      onClick={place ? () => onSelect(place) : undefined}
      className={place ? 'cursor-pointer' : undefined}
    >
      <polygon
        points={points([
          [u0, v1],
          [u1, v1],
          [u1 + 0.1, v1 + 0.1],
          [u0 + 0.1, v1 + 0.1],
        ])}
        fill="rgb(0 0 0 / 12%)"
      />
      <polygon
        points={points([
          [u0, v1, 0],
          [u1, v1, 0],
          [u1, v1, h],
          [u0, v1, h],
        ])}
        fill={colors.left}
        stroke={EDGE}
        strokeLinejoin="round"
      />
      <polygon
        points={points([
          [u1, v0, 0],
          [u1, v1, 0],
          [u1, v1, h],
          [u1, v0, h],
        ])}
        fill={colors.right}
        stroke={EDGE}
        strokeLinejoin="round"
      />
      {h > 30 && (
        <>
          <path d={windows(box, 'left')} fill="var(--card)" opacity="0.7" />
          <path d={windows(box, 'right')} fill="var(--card)" opacity="0.55" />
        </>
      )}
      <polygon
        points={points([
          [u0, v0, h],
          [u1, v0, h],
          [u1, v1, h],
          [u0, v1, h],
        ])}
        fill={colors.top}
        stroke={selected ? 'var(--link)' : EDGE}
        strokeWidth={selected ? 4 : 1}
        strokeLinejoin="round"
      />
      {place && h > 20 && (
        <polygon
          points={points([
            [u0 + roofInset, v0 + roofInset, h],
            [u1 - roofInset, v0 + roofInset, h],
            [u1 - roofInset, v1 - roofInset, h],
            [u0 + roofInset, v1 - roofInset, h],
          ])}
          fill="var(--card)"
          opacity="0.4"
        />
      )}
      {place === 'square' && (
        <>
          <ellipse
            cx={centre.x}
            cy={centre.y}
            rx="34"
            ry="17"
            fill="var(--vie-tint)"
            stroke="var(--vie-text)"
            strokeWidth="2"
          />
          <ellipse
            cx={centre.x}
            cy={centre.y}
            rx="12"
            ry="6"
            fill="var(--vie-text)"
            opacity="0.5"
          />
        </>
      )}
    </g>
  );
}

function Tree({ u, v, size }: { u: number; v: number; size: number }) {
  const base = project(u, v);
  return (
    <g>
      <ellipse
        cx={base.x + 2}
        cy={base.y + 1}
        rx={size * 0.9}
        ry={size * 0.4}
        fill="rgb(0 0 0 / 14%)"
      />
      <rect
        x={base.x - 1.5}
        y={base.y - size}
        width="3"
        height={size}
        fill="var(--pegre-text)"
        opacity="0.7"
      />
      <circle
        cx={base.x}
        cy={base.y - size - size * 0.7}
        r={size * 0.95}
        fill="var(--economie-strong)"
      />
      <circle
        cx={base.x - size * 0.3}
        cy={base.y - size - size * 0.95}
        r={size * 0.5}
        fill="var(--economie-tint)"
        opacity="0.5"
      />
    </g>
  );
}

function CityLayersBase({ selected, onSelect }: Props) {
  const items: (
    | { kind: 'box'; box: Box; at: number }
    | { kind: 'tree'; id: string; u: number; v: number; size: number; at: number }
  )[] = [
    ...SCENE.boxes.map((box) => ({ kind: 'box' as const, box, at: depth(box) })),
    ...SCENE.trees.map((tree) => ({ kind: 'tree' as const, ...tree, at: tree.u * 2 + tree.v * 2 })),
  ].sort((a, b) => a.at - b.at);

  const slabLeft = points([
    [0, ROWS, 0],
    [COLS, ROWS, 0],
    [COLS, ROWS, -SLAB],
    [0, ROWS, -SLAB],
  ]);
  const slabRight = points([
    [COLS, 0, 0],
    [COLS, ROWS, 0],
    [COLS, ROWS, -SLAB],
    [COLS, 0, -SLAB],
  ]);
  const road = 'color-mix(in srgb, var(--ink) 16%, var(--card))';

  return (
    <g>
      {/* Eau autour de l'île. */}
      <rect x="-1800" y="-900" width="3800" height="2400" fill="var(--vie-tint)" />
      <g fill="none" stroke="var(--vie-text)" strokeWidth="2" opacity="0.18" strokeLinecap="round">
        {[
          [-640, 330, 90],
          [-560, 520, 70],
          [-380, 660, 110],
          [60, 760, 80],
          [470, 700, 100],
          [820, 540, 90],
          [900, 250, 70],
          [-700, 120, 80],
        ].map(([x, y, w]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}q${w! / 4} -10 ${w! / 2} 0t${w! / 2} 0`} />
        ))}
      </g>
      <polygon points={slabLeft} fill="color-mix(in srgb, var(--field-line) 38%, var(--card))" />
      <polygon points={slabRight} fill="color-mix(in srgb, var(--field-line) 52%, var(--card))" />
      <polygon
        points={points([
          [0, 0],
          [COLS, 0],
          [COLS, ROWS],
          [0, ROWS],
        ])}
        fill="var(--card)"
        stroke={EDGE}
      />
      {SCENE.blocks.map((b) => (
        <polygon
          key={b.id}
          points={points([
            [b.u0 - 0.15, b.v0 - 0.15],
            [b.u1 + 0.15, b.v0 - 0.15],
            [b.u1 + 0.15, b.v1 + 0.15],
            [b.u0 - 0.15, b.v1 + 0.15],
          ])}
          fill="color-mix(in srgb, var(--economie-tint) 70%, var(--card))"
        />
      ))}
      {ROAD_COLS.map((u) => (
        <polygon
          key={`cu${u}`}
          points={points([
            [u, 0],
            [u + 1, 0],
            [u + 1, ROWS],
            [u, ROWS],
          ])}
          fill={road}
        />
      ))}
      {ROAD_ROWS.map((v) => (
        <polygon
          key={`rv${v}`}
          points={points([
            [0, v],
            [COLS, v],
            [COLS, v + 1],
            [0, v + 1],
          ])}
          fill={road}
        />
      ))}
      <g fill="none" stroke="var(--card)" strokeWidth="1.6" strokeDasharray="9 9" opacity="0.85">
        {ROAD_COLS.map((u) => {
          const a = project(u + 0.5, 0.2);
          const b = project(u + 0.5, ROWS - 0.2);
          return <path key={`mu${u}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />;
        })}
        {ROAD_ROWS.map((v) => {
          const a = project(0.2, v + 0.5);
          const b = project(COLS - 0.2, v + 0.5);
          return <path key={`mv${v}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />;
        })}
      </g>
      {items.map((item) =>
        item.kind === 'box' ? (
          <Building
            key={item.box.id}
            box={item.box}
            selected={item.box.place === selected}
            onSelect={onSelect}
          />
        ) : (
          <Tree key={item.id} u={item.u} v={item.v} size={item.size} />
        ),
      )}
    </g>
  );
}

export const CityLayers = memo(CityLayersBase);
