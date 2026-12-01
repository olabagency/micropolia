import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { AchievementsState } from './state';

/** Succès du joueur. Le serveur les met à jour à chaque lecture. */
export function useAchievements(characterId: string | undefined) {
  return useQuery({
    queryKey: ['achievements', characterId],
    enabled: characterId !== undefined,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('achievements_state', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data as unknown as AchievementsState;
    },
  });
}
