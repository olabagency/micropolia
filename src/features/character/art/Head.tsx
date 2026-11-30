import { useId, type ReactNode } from 'react';
import type { Avatar } from '../avatar';
import { EYE_COLORS, HAIR_COLORS, SKINS } from './palette';

const FACES: Record<Avatar['face'], string> = {
  oval: 'M200 48C243 48 260 78 259 114C258 152 228 190 200 190C172 190 142 152 141 114C140 78 157 48 200 48Z',
  round:
    'M200 50C245 50 262 80 262 117C262 160 233 186 200 186C167 186 138 160 138 117C138 80 155 50 200 50Z',
  square:
    'M200 48C244 48 260 76 259 114L256 148C250 168 224 189 200 189C176 189 150 168 144 148L141 114C140 76 156 48 200 48Z',
  pointed:
    'M200 48C245 48 262 76 260 112C257 146 218 193 200 193C182 193 143 146 140 112C138 76 155 48 200 48Z',
};

const INK = '#2b1c1c';
const PAIR = [-1, 1] as const;

function Eye({ avatar, side }: { avatar: Avatar; side: -1 | 1 }) {
  const female = avatar.body === 'female';
  const outlines: Record<Avatar['eyes'], string> = {
    almond: 'M-17 2Q-6-12 8-10Q16-8 18-1Q10 11-3 10Q-13 9-17 2Z',
    round: 'M-15 0C-14-17 15-17 16 0C15 15-14 15-15 0Z',
    narrow: 'M-18 1Q-4-8 9-7L19-2Q8 8-3 7Q-13 7-18 1Z',
    soft: 'M-16-1Q-4-13 10-9Q17-5 16 5Q6 11-5 10Q-15 7-16-1Z',
  };
  const lids: Record<Avatar['eyes'], string> = {
    almond: 'M-18 2Q-6-13 8-11Q17-9 20-2',
    round: 'M-16-1C-13-18 15-18 17-1',
    narrow: 'M-19 1Q-4-9 9-8L21-3',
    soft: 'M-17-1Q-4-14 10-10Q17-6 18 4',
  };
  const clip = useId();
  const iris = avatar.eyes === 'narrow' ? 7.5 : 9;
  return (
    // Miroir pour l'œil de gauche, afin que le coin externe soit du bon côté.
    <g transform={`translate(${200 + side * 28} 120) scale(${side} 1)`}>
      <path d={outlines[avatar.eyes]} fill="#fff" />
      <clipPath id={clip}>
        <path d={outlines[avatar.eyes]} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle r={iris} fill={EYE_COLORS[avatar.eyeColor]} />
        <circle r={iris * 0.5} fill={INK} />
        <circle cx={-side * 3} cy="-3.5" r="3" fill="#fff" />
        <circle cx={side * 3} cy="3.5" r="1.4" fill="#fff" />
      </g>
      <path
        d={lids[avatar.eyes]}
        fill="none"
        stroke={INK}
        strokeWidth={female ? 4.2 : 3.2}
        strokeLinecap="round"
      />
      {female && (
        <path d="M13-9 21-14M17-5 25-8" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      )}
    </g>
  );
}

const BROWS: Record<Avatar['brows'], { d: string; width: number }> = {
  soft: { d: 'M-15 3Q0-5 17 1', width: 4 },
  straight: { d: 'M-15 0 17-2', width: 4.5 },
  arched: { d: 'M-15 4Q4-12 18 2', width: 3.5 },
  thick: { d: 'M-15 2Q1-6 18 0', width: 7.5 },
};

const NOSES: Record<Avatar['nose'], string> = {
  small: 'M197 143q2 4 8 2',
  straight: 'M203 126q1 12 5 17q-3 4-10 3',
  wide: 'M190 142q-3 7 5 6m15-6q3 7-5 6m-10 0q5 3 10 0',
};

function Mouth({ avatar }: { avatar: Avatar }) {
  const line = SKINS[avatar.skin].line;
  const lips = avatar.body === 'female' ? '#c65a68' : line;
  const stroke = { fill: 'none', stroke: lips, strokeWidth: 3.2, strokeLinecap: 'round' as const };
  const shapes: Record<Avatar['mouth'], ReactNode> = {
    smile: <path d="M184 161q16 13 32 0" {...stroke} />,
    grin: (
      <>
        <path
          d="M182 159q18 5 36 0q-3 18-18 18t-18-18Z"
          fill="#fff"
          stroke={lips}
          strokeWidth="2.6"
        />
        <path d="M185 165q15 4 30 0" fill="none" stroke="#e4d4d4" strokeWidth="1.4" />
      </>
    ),
    neutral: <path d="M188 165q12 3 24 0" {...stroke} />,
    smirk: <path d="M186 167q16 5 29-9" {...stroke} />,
    full: (
      <>
        <path d="M185 164q7-8 15-3q8-5 15 3q-6 12-15 12t-15-12Z" fill={lips} />
        <path d="M186 165q14 5 28 0" fill="none" stroke="#7e2f3b" strokeWidth="1.8" />
      </>
    ),
  };
  return shapes[avatar.mouth];
}

function FacialHair({ avatar, faceClip }: { avatar: Avatar; faceClip: string }) {
  const tone = HAIR_COLORS[avatar.hairColor];
  switch (avatar.facialHair) {
    case 'none':
      return null;
    case 'stubble':
      return (
        <g clipPath={`url(#${faceClip})`}>
          <path
            d="M130 130q18 26 39 22q12-4 31-3q19-1 31 3q21 4 39-22v80H130Z"
            fill={tone.fill}
            opacity="0.25"
          />
        </g>
      );
    case 'mustache':
      return <path d="M200 150q-12-6-27 6q15 3 27-3q12 6 27 3q-15-12-27-6Z" fill={tone.fill} />;
    case 'goatee':
      return (
        <path
          d="M200 152q-16-6-24 12l4 16q8 14 20 14t20-14l4-16q-8-18-24-12Zm-17 12q17-9 34 0q-4 15-17 15t-17-15Z"
          fill={tone.fill}
          fillRule="evenodd"
        />
      );
    case 'beard':
      return (
        <path
          d="M141 124q7 30 27 27q14-5 32-1q18-4 32 1q20 3 27-27q6 52-24 70q-35 22-70 0q-30-18-24-70Zm41 38q2 18 18 18t18-18q-18-8-36 0Z"
          fill={tone.fill}
          stroke={tone.line}
          strokeWidth="2"
          fillRule="evenodd"
        />
      );
  }
}

function Details({ avatar }: { avatar: Avatar }) {
  const skin = SKINS[avatar.skin];
  if (avatar.details === 'blush') {
    return (
      <g fill="#e4566c" opacity="0.3">
        <ellipse cx="163" cy="143" rx="13" ry="7" />
        <ellipse cx="237" cy="143" rx="13" ry="7" />
      </g>
    );
  }
  if (avatar.details === 'freckles') {
    return (
      <g fill={skin.line} opacity="0.65">
        {[
          [158, 139],
          [166, 144],
          [174, 138],
          [162, 149],
          [226, 138],
          [234, 144],
          [242, 139],
          [238, 149],
          [194, 134],
          [206, 134],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />
        ))}
      </g>
    );
  }
  if (avatar.details === 'mole') return <circle cx="224" cy="157" r="2.6" fill={INK} />;
  return null;
}

function Glasses({ style }: { style: Avatar['glasses'] }) {
  if (style === 'none') return null;
  const frame = style === 'bold' ? 8 : 3.6;
  const color = style === 'round' ? '#8a6a2a' : '#16121a';
  return (
    <g fill="#bfe0ff" fillOpacity="0.14" stroke={color} strokeWidth={frame} strokeLinejoin="round">
      {style === 'round' ? (
        <>
          <circle cx="172" cy="121" r="22" />
          <circle cx="228" cy="121" r="22" />
        </>
      ) : (
        <>
          <rect x="146" y="103" width="48" height="36" rx={style === 'bold' ? 9 : 5} />
          <rect x="206" y="103" width="48" height="36" rx={style === 'bold' ? 9 : 5} />
        </>
      )}
      <path d="M194 115q6-5 12 0M148 113l-9-3m113 3 9-3" fill="none" />
    </g>
  );
}

export function Head({ avatar }: { avatar: Avatar }) {
  const skin = SKINS[avatar.skin];
  const brow = BROWS[avatar.brows];
  const browColor = HAIR_COLORS[avatar.hairColor].line;
  const faceClip = useId();
  return (
    <g>
      {PAIR.map((side) => (
        <g key={side} transform={`translate(${200 + side * 59} 126) scale(${side * 0.86} 0.86)`}>
          <path
            d="M-4-14C12-22 18-4 10 10Q4 20-4 14Z"
            fill={skin.fill}
            stroke={skin.line}
            strokeWidth="2.4"
          />
          <path d="M2-8q8 2 4 14" fill="none" stroke={skin.line} strokeWidth="1.6" />
        </g>
      ))}
      <path d={FACES[avatar.face]} fill={skin.fill} stroke={skin.line} strokeWidth="2.4" />
      <path d="M257 104q2 52-38 78q26-30 28-66Z" fill={skin.shade} opacity="0.6" />
      <Details avatar={avatar} />
      <clipPath id={faceClip}>
        <path d={FACES[avatar.face]} />
      </clipPath>
      <FacialHair avatar={avatar} faceClip={faceClip} />
      {PAIR.map((side) => (
        <g key={side}>
          <Eye avatar={avatar} side={side} />
          <path
            d={brow.d}
            transform={`translate(${200 + side * 29} 99) scale(${side} 1)`}
            fill="none"
            stroke={browColor}
            strokeWidth={brow.width}
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d={NOSES[avatar.nose]}
        fill="none"
        stroke={skin.line}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <Mouth avatar={avatar} />
      {(avatar.accessory === 'studs' || avatar.accessory === 'hoops') && (
        <g
          fill={avatar.accessory === 'studs' ? '#f6c53b' : 'none'}
          stroke="#c8901a"
          strokeWidth={avatar.accessory === 'studs' ? 1.5 : 3.5}
        >
          <circle
            cx="137"
            cy={avatar.accessory === 'studs' ? 139 : 149}
            r={avatar.accessory === 'studs' ? 4.5 : 10}
          />
          <circle
            cx="263"
            cy={avatar.accessory === 'studs' ? 139 : 149}
            r={avatar.accessory === 'studs' ? 4.5 : 10}
          />
        </g>
      )}
      <Glasses style={avatar.glasses} />
    </g>
  );
}
