import type { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

/** undefined = chargement ; null = déconnecté. */
export const SessionContext = createContext<Session | null | undefined>(undefined);

export function useSession() {
  return useContext(SessionContext);
}
