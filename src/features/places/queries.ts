import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { parseState } from '../needs/state';

/** Relevé du compte : les 50 derniers mouvements d'argent. */
export function useStatement(characterId: string) {
  return useQuery({
    queryKey: ['statement', characterId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_statement', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return data;
    },
  });
}

/** État des besoins du personnage, partagé avec l'accueil. */
export function useHealthState(characterId: string) {
  return useQuery({
    queryKey: ['character-state', characterId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('character_state', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return parseState(data);
    },
  });
}
