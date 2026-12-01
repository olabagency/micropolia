import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { requireSupabase } from '../../lib/supabase';

const HEARTBEAT_MS = 60_000;

/** Signale que le joueur est connecté tant que l'app est ouverte. */
export function usePresenceHeartbeat(characterId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!characterId) return;
    const beat = () => {
      if (document.visibilityState === 'hidden') return;
      // L'appel ne part que si on attend son résultat : sans « then », rien n'est envoyé.
      void requireSupabase()
        .rpc('touch_presence', { p_character_id: characterId })
        .then(() => queryClient.invalidateQueries({ queryKey: ['city-counts'] }));
    };
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', beat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', beat);
    };
  }, [characterId, queryClient]);
}

export function useOnlinePlayers() {
  return useQuery({
    queryKey: ['online'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('online_players');
      if (error) throw error;
      return data;
    },
  });
}

export function useJobPage(characterId: string | undefined) {
  return useQuery({
    queryKey: ['job-page', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('job_page', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data[0] ?? null;
    },
  });
}

export function useSaveJobPresentation(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { error } = await requireSupabase().rpc('save_job_presentation', {
        p_character_id: characterId,
        p_body: body,
      });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['job-page'] }),
  });
}

const ERRORS = ['text_not_allowed', 'text_too_long', 'no_job'] as const;
export function placeErrorKey(message: string | undefined) {
  return `place.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}

/** Totaux de la cité pour la barre du haut : inscrits, actifs (7 jours) et connectés (1 heure). */
export function useCityCounts() {
  return useQuery({
    queryKey: ['city-counts'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('city_counts');
      if (error) throw error;
      const row = data[0];
      return row
        ? {
            registered: Number(row.registered),
            active: Number(row.active),
            online: Number(row.online),
          }
        : null;
    },
  });
}
