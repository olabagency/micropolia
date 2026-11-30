/* Corps de face, sur une grille de 400 × 880. L'axe central est à x = 200. */
import type { Avatar } from '../avatar';
import { SKINS, UNDERWEAR_COLORS } from './palette';

type Shape = {
  neck: number;
  shoulder: number;
  chest: number;
  waist: number;
  hip: number;
  knee: number;
  ankle: number;
  arm: number;
};

const SHAPES: Record<Avatar['body'], Shape> = {
  male: { neck: 23, shoulder: 80, chest: 65, waist: 50, hip: 55, knee: 45, ankle: 36, arm: 29 },
  female: { neck: 17, shoulder: 62, chest: 49, waist: 36, hip: 61, knee: 39, ankle: 30, arm: 21 },
};

const BUILDS: Record<Avatar['build'], number> = { slim: 0.89, average: 1, strong: 1.14 };

export function shapeFor(body: Avatar['body'], build: Avatar['build']): Shape {
  const base = SHAPES[body];
  const k = BUILDS[build];
  return {
    neck: base.neck * (1 + (k - 1) * 0.5),
    shoulder: base.shoulder * (1 + (k - 1) * 0.7),
    chest: base.chest * k,
    waist: base.waist * k,
    hip: base.hip * (1 + (k - 1) * 0.8),
    knee: base.knee * (1 + (k - 1) * 0.6),
    ankle: base.ankle * (1 + (k - 1) * 0.4),
    arm: base.arm * k,
  };
}

/** Cou, buste et jambes en un seul tracé. */
export function trunkPath(s: Shape): string {
  const r = (d: number) => 200 + d;
  const l = (d: number) => 200 - d;
  return [
    `M${l(s.neck)} 160`,
    `L${r(s.neck)} 160`,
    `C${r(s.neck)} 208 ${r(s.neck + 3)} 212 ${r(s.shoulder * 0.55)} 220`,
    `C${r(s.shoulder * 0.85)} 227 ${r(s.shoulder - 8)} 232 ${r(s.shoulder - 10)} 250`,
    `C${r(s.chest + 3)} 270 ${r(s.chest + 2)} 290 ${r(s.chest - 2)} 305`,
    `C${r(s.chest - 6)} 335 ${r(s.waist)} 355 ${r(s.waist)} 385`,
    `C${r(s.waist)} 415 ${r(s.hip)} 428 ${r(s.hip + 1)} 468`,
    `C${r(s.hip + 3)} 525 ${r(s.knee + 3)} 590 ${r(s.knee)} 640`,
    `C${r(s.knee - 2)} 662 ${r(s.knee + 6)} 678 ${r(s.knee + 3)} 708`,
    `C${r(s.knee - 2)} 755 ${r(s.ankle)} 785 ${r(s.ankle)} 822`,
    `L${r(15)} 822`,
    `C${r(15)} 780 ${r(8)} 735 ${r(10)} 700`,
    `C${r(12)} 675 ${r(10)} 665 ${r(11)} 640`,
    `C${r(11)} 590 ${r(3)} 540 ${r(1)} 498`,
    `L${l(1)} 498`,
    `C${l(3)} 540 ${l(11)} 590 ${l(11)} 640`,
    `C${l(10)} 665 ${l(12)} 675 ${l(10)} 700`,
    `C${l(8)} 735 ${l(15)} 780 ${l(15)} 822`,
    `L${l(s.ankle)} 822`,
    `C${l(s.ankle)} 785 ${l(s.knee - 2)} 755 ${l(s.knee + 3)} 708`,
    `C${l(s.knee + 6)} 678 ${l(s.knee - 2)} 662 ${l(s.knee)} 640`,
    `C${l(s.knee + 3)} 590 ${l(s.hip + 3)} 525 ${l(s.hip + 1)} 468`,
    `C${l(s.hip)} 428 ${l(s.waist)} 415 ${l(s.waist)} 385`,
    `C${l(s.waist)} 355 ${l(s.chest - 6)} 335 ${l(s.chest - 2)} 305`,
    `C${l(s.chest + 2)} 290 ${l(s.chest + 3)} 270 ${l(s.shoulder - 10)} 250`,
    `C${l(s.shoulder - 8)} 232 ${l(s.shoulder * 0.85)} 227 ${l(s.shoulder * 0.55)} 220`,
    `C${l(s.neck + 3)} 212 ${l(s.neck)} 208 ${l(s.neck)} 160`,
    'Z',
  ].join(' ');
}

/**
 * Bras côté droit de l'image ; l'autre est son miroir. Le contour s'arrête à
 * l'aisselle et en haut de l'épaule, pour que le bras prolonge le buste sans couture.
 */
function armPaths(s: Shape): { fill: string; line: string } {
  const x = (d: number) => 200 + s.shoulder + d;
  const a = s.arm;
  const line = [
    `M${x(-22)} 229`,
    `C${x(-2)} 230 ${x(11)} 248 ${x(11)} 274`,
    `C${x(12)} 308 ${x(15)} 338 ${x(18)} 364`,
    `C${x(27)} 392 ${x(32)} 428 ${x(32)} 464`,
    `C${x(40)} 478 ${x(43)} 496 ${x(40)} 516`,
    `C${x(39)} 528 ${x(31)} 529 ${x(31)} 517`,
    `C${x(29)} 532 ${x(21)} 532 ${x(22)} 517`,
    `C${x(18)} 527 ${x(11)} 522 ${x(13)} 508`,
    `L${x(14)} 495`,
    `C${x(8)} 506 ${x(1)} 504 ${x(4)} 492`,
    `C${x(7)} 482 ${x(30 - a * 0.65)} 476 ${x(32 - a * 0.65)} 462`,
    `C${x(30 - a * 0.75)} 432 ${x(18 - a * 0.9)} 400 ${x(18 - a)} 368`,
    `C${x(14 - a)} 338 ${x(8 - a)} 310 ${x(-18)} 282`,
  ].join(' ');
  return { line, fill: `${line} C${x(-32)} 262 ${x(-34)} 236 ${x(-22)} 229 Z` };
}

function footPath(s: Shape): string {
  return [
    `M215 816 L${200 + s.ankle} 816`,
    `C${200 + s.ankle + 1} 830 ${200 + s.ankle + 20} 838 ${200 + s.ankle + 20} 850`,
    `C${200 + s.ankle + 19} 862 ${200 + s.ankle} 862 233 861`,
    'C216 861 209 856 211 844 C213 834 215 828 215 816 Z',
  ].join(' ');
}

const MIRROR = 'translate(400 0) scale(-1 1)';

type Props = { avatar: Avatar; clipId: string };

export function Body({ avatar, clipId }: Props) {
  const skin = SKINS[avatar.skin];
  const wear = UNDERWEAR_COLORS[avatar.underwearColor];
  const s = shapeFor(avatar.body, avatar.build);
  const trunk = trunkPath(s);
  const arm = armPaths(s);
  const female = avatar.body === 'female';
  const outline = { stroke: skin.line, strokeWidth: 2.4, strokeLinejoin: 'round' as const };

  return (
    <g>
      <clipPath id={clipId}>
        <path d={trunk} />
      </clipPath>

      {[undefined, MIRROR].map((transform) => (
        <g key={transform ?? 'right'} transform={transform}>
          <path d={footPath(s)} fill={skin.fill} {...outline} />
          <path
            d={`M${200 + s.ankle + 4} 856q3-6 7-1m-17 3q3-6 7-1`}
            fill="none"
            stroke={skin.line}
            strokeWidth="1.4"
          />
        </g>
      ))}

      <path d={trunk} fill={skin.fill} {...outline} />
      <g clipPath={`url(#${clipId})`}>
        {/* Ombres : sous le menton, flancs et intérieur des jambes. */}
        <path d="M150 150h100v38q-24 26-50 24t-50-24Z" fill={skin.shade} />
        <path
          d={`M${200 + s.chest - 14} 262C${200 + s.waist - 12} 340 ${200 + s.waist - 12} 390 ${200 + s.hip - 8} 460C${200 + s.hip - 14} 560 ${200 + s.knee - 12} 640 ${200 + s.ankle - 7} 822H300V250Z`}
          fill={skin.shade}
          opacity="0.75"
        />
        <path
          d="M200 498c-3 50-15 100-15 142s6 120-4 182h11c6-70-1-150 1-182 2-40 7-100 7-142Z"
          fill={skin.shade}
          opacity="0.7"
        />
      </g>

      <g fill="none" stroke={skin.line} strokeWidth="1.8" strokeLinecap="round" opacity="0.7">
        {/* Clavicules, nombril, genoux. */}
        <path d={`M${200 - 8} 228q-14 6-${s.chest * 0.55} 0M208 228q14 6 ${s.chest * 0.55} 0`} />
        <path d="M200 392q-3 6 1 10" />
        <path d="M172 648q9 7 18 0m20 0q9 7 18 0" />
        {!female && (
          <>
            <path
              d={`M${200 - s.chest + 14} 288q20 18 ${s.chest - 18} 4m8 0q${s.chest - 34} 14 ${s.chest - 18} -4`}
            />
            <path d="M200 304v58" opacity="0.5" />
          </>
        )}
      </g>

      {/* Sous-vêtements, taillés exactement sur le corps. */}
      <g clipPath={`url(#${clipId})`} stroke={wear.trim} strokeWidth="2.4">
        {female ? (
          <>
            <path
              d="M0 440Q200 458 400 440V458C270 466 226 490 210 516H190C174 490 130 466 0 458Z"
              fill={wear.fill}
            />
            <path d="M0 447Q200 465 400 447" fill="none" />
            <path
              d="M100 278C140 280 158 264 170 252Q182 276 200 280Q218 276 230 252C242 264 260 280 300 278V316Q250 330 222 322Q208 316 200 304Q192 316 178 322Q150 330 100 316Z"
              fill={wear.fill}
            />
            <path
              d="M120 313Q150 325 178 317Q192 311 200 299Q208 311 222 317Q250 325 280 313"
              fill="none"
            />
          </>
        ) : (
          <>
            <path
              d="M0 424Q200 440 400 424V548Q250 560 207 552L200 508L193 552Q150 560 0 548Z"
              fill={wear.fill}
            />
            <path d="M0 424Q200 440 400 424v15Q200 455 0 439Z" fill={wear.trim} />
            <path
              d="M200 453v55M186 456q-4 30 14 46q18-16 14-46M0 540q150 12 192 4m16 0q42 8 192-4"
              fill="none"
            />
          </>
        )}
      </g>
      {female && (
        <path
          d={`M178 253 ${200 - s.neck - 15} 222M222 253 ${200 + s.neck + 15} 222`}
          fill="none"
          stroke={wear.fill}
          strokeWidth="6"
          strokeLinecap="round"
        />
      )}
      <path d={trunk} fill="none" {...outline} />

      {[undefined, MIRROR].map((transform) => (
        <g key={transform ?? 'right'} transform={transform}>
          <path d={arm.fill} fill={skin.fill} />
          <path d={arm.line} fill="none" strokeLinecap="round" {...outline} />
          <path
            d={`M${200 + s.shoulder + 6} 262C${200 + s.shoulder + 8} 320 ${200 + s.shoulder + 26} 390 ${200 + s.shoulder + 28} 462C${200 + s.shoulder + 18} 420 ${200 + s.shoulder - 4} 340 ${200 + s.shoulder + 6} 262Z`}
            fill={skin.shade}
            opacity="0.8"
          />
          <path
            d={`M${200 + s.shoulder + 22} 498v18m9-20v19m-27-23q8-8 10-2`}
            fill="none"
            stroke={skin.line}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}
