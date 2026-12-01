import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Assemble des classes Tailwind sans doublon. Les composants shadcn et 21st.dev l'attendent ici. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
