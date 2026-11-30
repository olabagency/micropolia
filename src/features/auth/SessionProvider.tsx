import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { requireSupabase } from '../../lib/supabase';
import { SessionContext } from './session';

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    const { data } = requireSupabase().auth.onAuthStateChange((event, next) => {
      // Les données d'un compte ne doivent pas rester visibles pour le suivant.
      if (event === 'SIGNED_OUT') queryClient.clear();
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <SessionContext value={session}>{children}</SessionContext>;
}
