import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { InteractionState } from './catalog';

/** Compteurs, délais et accord du citoyen, pour chaque geste. */
export function useInteractionState(myId: string, otherId: string) {
  return useQuery({
    queryKey: ['interaction-state', myId, otherId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('interaction_state', {
        p_character_id: myId,
        p_other_id: otherId,
      });
      if (error) throw error;
      return data.map((row) => ({ ...row, total: Number(row.total) })) as InteractionState[];
    },
  });
}

export function useSendInteraction(myId: string, otherId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (type: string) => {
      const { error } = await requireSupabase().rpc('send_interaction', {
        p_sender_id: myId,
        p_receiver_id: otherId,
        p_type: type,
      });
      if (error) throw error;
    },
    // Même après un refus, on relit l'état réel : délai, accord et compteurs.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['interaction-state', myId, otherId] }),
        queryClient.invalidateQueries({ queryKey: ['journal'] }),
        queryClient.invalidateQueries({ queryKey: ['journal-summary'] }),
      ]),
  });
}

export function useMyInteractionsOpen(characterId: string) {
  return useQuery({
    queryKey: ['interactions-open', characterId],
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_interactions_open', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useSetInteractionsOpen(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (open: boolean) => {
      const { error } = await requireSupabase().rpc('set_interactions_open', {
        p_character_id: characterId,
        p_open: open,
      });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['interactions-open'] }),
  });
}

const ERRORS = [
  'unknown_type',
  'player_not_found',
  'interactions_closed',
  'cooldown',
  'too_many_interactions',
] as const;
export function interactionErrorKey(message: string | undefined) {
  return `interactions.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
