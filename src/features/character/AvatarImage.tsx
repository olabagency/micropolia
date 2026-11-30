import { useId } from 'react';
import { Body } from './art/Body';
import { hairLayers } from './art/Hair';
import { Head } from './art/Head';
import { BACKGROUNDS } from './art/palette';
import type { Avatar } from './avatar';

/** Cadrages du même dessin. */
export const VIEWS = {
  full: '40 0 320 880',
  portrait: '85 15 230 230',
  face: '125 55 150 150',
  hair: '100 5 200 220',
  torso: '70 170 260 400',
} as const;

type Props = {
  avatar: Avatar;
  view?: keyof typeof VIEWS;
  label?: string;
  className?: string;
};

/** Avatar composé par couches. Sans `label`, il est décoratif pour les lecteurs d'écran. */
export function AvatarImage({ avatar, view = 'full', label, className }: Props) {
  const id = useId();
  const [from, to] = BACKGROUNDS[avatar.background];
  const hair = hairLayers(avatar);

  return (
    <svg
      viewBox={VIEWS[view]}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
      <rect x="-200" y="-100" width="800" height="1100" fill={`url(#${id}-bg)`} />
      {view === 'full' && (
        <ellipse cx="200" cy="860" rx="105" ry="12" fill="#1a183e" opacity="0.12" />
      )}
      {hair.back}
      <Body avatar={avatar} clipId={`${id}-body`} />
      {avatar.accessory === 'necklace' && (
        <>
          <path d="M178 214q22 38 44 0" fill="none" stroke="#e0a82a" strokeWidth="3" />
          <circle cx="200" cy="235" r="5" fill="#f6c53b" stroke="#c8901a" strokeWidth="1.5" />
        </>
      )}
      <Head avatar={avatar} />
      {hair.front}
    </svg>
  );
}
