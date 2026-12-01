import { type ReactNode } from 'react';
import { FALLBACKS } from './fallbacks';

export const ART_KEYS = [
  'hub-map',
  'hub-mail',
  'hub-square',
  'hub-journal',
  'guide',
  'mascot',
  'logo',
  'coma',
] as const;
export type ArtKey = (typeof ART_KEYS)[number];

// Toute image déposée dans src/assets/illustrations est prise telle quelle, sans code à changer.
const files = import.meta.glob('../../assets/illustrations/*.{webp,png,jpg,jpeg,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const provided: Partial<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path
      .split('/')
      .pop()!
      .replace(/\.[^.]+$/, ''),
    url,
  ]),
);

type Props = { name: ArtKey; className?: string; alt?: string };

/** Une illustration du jeu : l'image fournie si elle existe, sinon un dessin provisoire. */
export function Illustration({ name, className, alt = '' }: Props): ReactNode {
  const url = provided[name];
  if (url) {
    return <img src={url} alt={alt} className={className} draggable={false} loading="lazy" />;
  }
  const Fallback = FALLBACKS[name];
  return <Fallback className={className} alt={alt} />;
}
