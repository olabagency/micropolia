import { Hand, HandMetal } from 'lucide-react';
import type { ReactNode } from 'react';

/** Gestes amicaux, dans l'ordre du catalogue de la base (`interaction_types`). */
export const INTERACTIONS = ['wave', 'hug', 'kiss', 'high_five', 'cheer'] as const;
export type InteractionKey = (typeof INTERACTIONS)[number];

export const isInteraction = (value: string): value is InteractionKey =>
  INTERACTIONS.includes(value as InteractionKey);

/** Lèvres, dessinées ici : aucune icône de la bibliothèque n'en propose. */
function Lips() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M2.5 12.5C5 8.5 8.5 8.5 12 10.5c3.5-2 7-2 9.5 2-2.5 5-6 6-9.5 6s-7-1-9.5-6Z" />
      <path d="M2.5 12.5h19" />
    </svg>
  );
}

/** Le glyphe de chaque geste : un des trois glyphes de PulseHeart, ou une icône à soi. */
export const ICONS: Record<InteractionKey, 'heart' | 'star' | 'thumb' | ReactNode> = {
  wave: <Hand aria-hidden />,
  hug: 'heart',
  kiss: <Lips />,
  high_five: <HandMetal aria-hidden />,
  cheer: 'star',
};

export type InteractionState = {
  type: string;
  total: number;
  available_at: string | null;
  open: boolean;
};
