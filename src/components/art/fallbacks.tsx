import type { ComponentType } from 'react';
import type { ArtKey } from './Illustration';

type Props = { className?: string; alt?: string };

const INK = '#2b1d6e';
const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
};

function Frame({
  className,
  alt,
  children,
  box = '0 0 120 120',
}: Props & { children: React.ReactNode; box?: string }) {
  return (
    <svg
      viewBox={box}
      className={className}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {children}
    </svg>
  );
}

/** Petite île verte sur laquelle posent les icônes du menu. */
function Tile() {
  return (
    <>
      <path d="M8 88v8l52 22 52-22v-8" fill="#5fae52" {...line} />
      <path d="M8 88 60 68l52 20-52 22Z" fill="#9be07a" {...line} />
    </>
  );
}

function HubMap({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt}>
      <Tile />
      <path d="M24 78 40 52l22 10 24-24 14 24-18 28-22-10-22 20Z" fill="#fff4cf" {...line} />
      <path
        d="M40 52 44 82M62 62l-2 22M86 38l-2 24"
        fill="none"
        stroke={INK}
        strokeWidth={1.5}
        opacity={0.35}
      />
      <path
        d="M50 58c8 6 12 0 22-2"
        fill="none"
        stroke="#4aa3ff"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M62 12c-10 0-17 7-17 17 0 13 17 30 17 30s17-17 17-30c0-10-7-17-17-17Z"
        fill="#ff4d6d"
        {...line}
      />
      <circle cx="62" cy="29" r="6.5" fill="#fff" {...line} strokeWidth={2} />
    </Frame>
  );
}

function HubMail({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt}>
      <Tile />
      <rect x="55" y="64" width="10" height="34" rx="2" fill="#b9814a" {...line} />
      <rect
        x="40"
        y="28"
        width="30"
        height="22"
        rx="3"
        fill="#fff"
        {...line}
        transform="rotate(-8 55 39)"
      />
      <path
        d="m40 32 15 11 15-11"
        fill="none"
        {...line}
        strokeWidth={2.5}
        transform="rotate(-8 55 39)"
      />
      <path d="M26 66a34 22 0 0 1 68 0v6H26Z" fill="#ff5b5b" {...line} />
      <path d="M26 66h68" fill="none" {...line} strokeWidth={2} />
      <rect x="92" y="34" width="5" height="30" rx="2" fill="#ffd23f" {...line} strokeWidth={2.5} />
      <rect
        x="92"
        y="34"
        width="16"
        height="11"
        rx="2"
        fill="#ffd23f"
        {...line}
        strokeWidth={2.5}
      />
    </Frame>
  );
}

function HubSquare({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt}>
      <Tile />
      <ellipse cx="60" cy="86" rx="40" ry="13" fill="#f2c85b" {...line} />
      <ellipse cx="60" cy="83" rx="33" ry="9.5" fill="#7cc8ff" {...line} strokeWidth={2.5} />
      <rect x="55" y="50" width="10" height="32" fill="#f2c85b" {...line} />
      <ellipse cx="60" cy="52" rx="19" ry="6.5" fill="#f2c85b" {...line} />
      <ellipse cx="60" cy="50" rx="14" ry="4.5" fill="#7cc8ff" {...line} strokeWidth={2} />
      <path
        d="M60 46c-3-18-22-18-24-2M60 46c3-18 22-18 24-2"
        fill="none"
        stroke="#7cc8ff"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M60 46c-1-10 0-18 0-24"
        fill="none"
        stroke="#bfe6ff"
        strokeWidth={4}
        strokeLinecap="round"
      />
    </Frame>
  );
}

function HubJournal({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt}>
      <Tile />
      <path d="M26 50 60 36l34 14v38L60 102 26 88Z" fill="#7a5cf0" {...line} />
      <path d="M33 53 60 42l27 11v30L60 94 33 83Z" fill="#fff6d8" {...line} strokeWidth={2.5} />
      <path d="M60 42v52" fill="none" stroke={INK} strokeWidth={2.5} />
      <path
        d="M40 60l14 6M40 68l14 6M66 66l14-6M66 74l14-6"
        fill="none"
        stroke={INK}
        strokeWidth={2}
        opacity={0.45}
        strokeLinecap="round"
      />
      <circle cx="94" cy="62" r="7" fill="#ffd23f" {...line} strokeWidth={2.5} />
      <path d="M94 69v12" fill="none" {...line} strokeWidth={4} />
    </Frame>
  );
}

/** Personnage rond et rieur, en attendant le vrai dessin. `tone` : couleur de son corps. */
function Buddy({ className, alt, tone }: Props & { tone: string }) {
  return (
    <Frame className={className} alt={alt} box="0 0 160 200">
      <ellipse cx="80" cy="190" rx="44" ry="8" fill={INK} opacity={0.15} />
      <path
        d="M44 120c0-30 16-50 36-50s36 20 36 50v52c0 8-6 14-14 14H58c-8 0-14-6-14-14Z"
        fill={tone}
        {...line}
      />
      <path d="M116 112c14-6 24-20 22-34" fill="none" {...line} strokeWidth={9} stroke={INK} />
      <path
        d="M116 112c14-6 24-20 22-34"
        fill="none"
        stroke={tone}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx="80" cy="66" r="42" fill="#ffe0c2" {...line} />
      <path
        d="M40 58c4-26 22-34 42-32 20-2 34 10 38 32-12-10-26-14-40-12-16-2-30 2-40 12Z"
        fill="#7a4a2a"
        {...line}
      />
      <circle cx="64" cy="70" r="5.5" fill={INK} />
      <circle cx="96" cy="70" r="5.5" fill={INK} />
      <circle cx="66" cy="68" r="1.8" fill="#fff" />
      <circle cx="98" cy="68" r="1.8" fill="#fff" />
      <circle cx="52" cy="82" r="7" fill="#ff9db8" opacity={0.7} />
      <circle cx="108" cy="82" r="7" fill="#ff9db8" opacity={0.7} />
      <path d="M66 86c6 10 22 10 28 0" fill="#fff" {...line} strokeWidth={2.5} />
      <path
        d="M62 140h36M62 156h24"
        fill="none"
        stroke="#fff"
        strokeWidth={5}
        strokeLinecap="round"
        opacity={0.55}
      />
    </Frame>
  );
}

function Guide({ className, alt }: Props) {
  return <Buddy className={className} alt={alt} tone="#f7a8c8" />;
}
function Mascot({ className, alt }: Props) {
  return <Buddy className={className} alt={alt} tone="#8fd3f4" />;
}

function LogoMark({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt} box="0 0 120 120">
      <circle cx="60" cy="60" r="50" fill="#7146fd" {...line} />
      <path
        d="M26 82a34 34 0 0 1 68 0M40 82V64m11 18V54m12 28V58m11 24V68"
        fill="none"
        stroke="#fff"
        strokeWidth={6}
        strokeLinecap="round"
      />
    </Frame>
  );
}

function ComaArt({ className, alt }: Props) {
  return (
    <Frame className={className} alt={alt}>
      <path d="M52 40c-14-6-24-22-14-32 10-8 26 0 28 14l-4 14Z" fill="#b6e36b" {...line} />
      <ellipse cx="46" cy="22" rx="4" ry="6" fill="#fff" {...line} strokeWidth={2} />
      <path d="M40 104V52c0-14 10-22 24-22s24 8 24 22v52Z" fill="#c9cbd6" {...line} />
      <path d="M40 104h48v8H40Z" fill="#8f92a3" {...line} />
      <text x="64" y="68" textAnchor="middle" fontSize="18" fontWeight="800" fill={INK}>
        RIP
      </text>
      <path d="M20 108c4-10 10-12 16-8l4 8" fill="#ffd9b0" {...line} />
    </Frame>
  );
}

export const FALLBACKS: Record<ArtKey, ComponentType<Props>> = {
  'hub-map': HubMap,
  'hub-mail': HubMail,
  'hub-square': HubSquare,
  'hub-journal': HubJournal,
  guide: Guide,
  mascot: Mascot,
  logo: LogoMark,
  coma: ComaArt,
};
