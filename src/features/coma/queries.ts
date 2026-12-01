import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { ComaSummary } from './coma';

export function useComaState(characterId: string | undefined) {
  return useQuery({
    queryKey: ['coma', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('coma_state', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data as unknown as ComaSummary;
    },
  });
}

export function useReleaseSoul(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (confirm: string) => {
      const { error } = await requireSupabase().rpc('release_soul', {
        p_character_id: characterId,
        p_confirm: confirm,
      });
      if (error) throw error;
    },
    // Le personnage est retiré : la liste change et le portail renvoie vers la création.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
