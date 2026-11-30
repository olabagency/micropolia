import type { ReactNode } from 'react';
import type { Avatar } from '../avatar';
import { HAIR_COLORS } from './palette';

type Layers = { back?: ReactNode; front?: ReactNode };

/** Une mèche pleine avec son contour, et des reflets facultatifs. */
function layers(color: Avatar['hairColor'], style: Avatar['hair']): Layers {
  const tone = HAIR_COLORS[color];
  const lock = (d: string) => (
    <path d={d} fill={tone.fill} stroke={tone.line} strokeWidth="2.4" strokeLinejoin="round" />
  );
  const shine = (d: string) => (
    <path d={d} fill="none" stroke={tone.shade} strokeWidth="4" strokeLinecap="round" />
  );
  // Frange commune aux coupes longues.
  const fringe = (
    <>
      {lock(
        'M139 124C130 66 160 36 202 36C246 36 272 68 261 124C252 108 248 92 246 78C228 92 204 96 182 90C194 82 202 72 206 62C190 86 168 96 152 96C146 104 142 114 139 124Z',
      )}
      {shine('M166 58q20-16 46-12M232 56q14 10 18 26')}
    </>
  );
  // Contours puis remplissages : les boucles se fondent en une seule masse.
  const curls = (circles: [number, number, number][]) => (
    <g>
      <g fill={tone.line}>
        {circles.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r + 2} />
        ))}
      </g>
      <g fill={tone.fill}>
        {circles.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <g fill="none" stroke={tone.shade} strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
        {circles.map(([x, y, r]) => (
          <path
            key={`${x}-${y}`}
            d={`M${x - r * 0.45} ${y - r * 0.2}q${r * 0.2} ${-r * 0.45} ${r * 0.65} ${-r * 0.35}`}
          />
        ))}
      </g>
    </g>
  );

  switch (style) {
    case 'swept':
      return {
        front: (
          <>
            {lock(
              'M141 118C134 92 136 72 146 60C146 40 168 28 188 32C200 16 232 18 246 30C262 34 268 50 262 58C270 76 266 98 259 118C255 104 252 90 248 80C226 70 196 80 170 76C160 78 150 86 148 96Z',
            )}
            {shine('M160 52q24-22 66-20M168 66q32-12 62-18M236 40q14 6 18 18')}
          </>
        ),
      };
    case 'short':
      return {
        front: (
          <>
            {lock(
              'M140 116C132 60 164 38 200 38C240 38 270 62 260 116C254 100 252 90 246 82C236 92 224 82 214 90C204 80 192 92 180 82C170 92 160 82 153 90C147 98 143 106 140 116Z',
            )}
            {shine('M170 56q22-12 48-6')}
          </>
        ),
      };
    case 'buzz':
      return {
        front: (
          <path
            d="M142 106C140 66 165 45 200 45C235 45 260 66 258 106C248 84 234 72 200 72S152 84 142 106Z"
            fill={tone.fill}
            opacity="0.82"
          />
        ),
      };
    case 'curly':
      return {
        back: curls([
          [148, 96, 24],
          [166, 60, 27],
          [200, 46, 29],
          [234, 60, 27],
          [252, 96, 24],
          [142, 132, 18],
          [258, 132, 18],
        ]),
        front: curls([
          [152, 84, 15],
          [170, 66, 19],
          [196, 60, 21],
          [222, 62, 20],
          [244, 78, 16],
          [184, 76, 12],
          [210, 76, 13],
        ]),
      };
    case 'afro':
      return {
        back: curls([
          [200, 66, 66],
          [142, 98, 40],
          [258, 98, 40],
          [160, 52, 36],
          [240, 52, 36],
          [200, 36, 34],
          [138, 134, 22],
          [262, 134, 22],
        ]),
        front: curls([
          [150, 90, 15],
          [166, 70, 18],
          [188, 60, 19],
          [214, 60, 19],
          [236, 70, 18],
          [250, 90, 15],
        ]),
      };
    case 'bob':
      return {
        back: lock(
          'M130 190C118 90 142 32 200 32S282 90 270 190Q248 200 230 186Q200 196 170 186Q152 200 130 190Z',
        ),
        front: fringe,
      };
    case 'long':
      return {
        back: lock(
          'M134 306C112 220 118 130 136 82C150 44 172 32 200 32S250 44 264 82C282 130 288 220 266 306Q236 318 222 292Q200 300 178 292Q164 318 134 306Z',
        ),
        front: fringe,
      };
    case 'wavy':
      return {
        back: lock(
          'M136 300C104 292 128 262 120 240C106 222 130 200 124 176C116 150 126 120 134 88C148 46 172 30 200 30S252 46 266 88C274 120 284 150 276 176C270 200 294 222 280 240C272 262 296 292 264 300C250 316 232 306 232 288Q200 300 168 288C168 306 150 316 136 300Z',
        ),
        front: fringe,
      };
    case 'ponytail':
      return {
        back: lock(
          'M232 52C284 40 304 96 290 144C282 176 296 206 274 238C270 210 252 190 258 158C264 122 250 92 230 84Z',
        ),
        front: fringe,
      };
    case 'bun':
      return {
        back: (
          <>
            <circle cx="200" cy="32" r="27" fill={tone.fill} stroke={tone.line} strokeWidth="2.4" />
            {shine('M184 24q14-14 30-4')}
          </>
        ),
        front: fringe,
      };
    case 'none':
      return {};
  }
}

export function hairLayers(avatar: Avatar): Layers {
  return layers(avatar.hairColor, avatar.hair);
}
