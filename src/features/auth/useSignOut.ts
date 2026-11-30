import { useMutation } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';

/** Déconnecte cet appareil uniquement. */
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      const { error } = await requireSupabase().auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
  });
}
