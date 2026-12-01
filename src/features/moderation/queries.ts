import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { useSession } from '../auth/session';

export const REASONS = ['name', 'behaviour', 'underage', 'other'] as const;
export type Reason = (typeof REASONS)[number];

export function useIsModerator() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: ['moderator', userId],
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('account_roles')
        .select('role')
        .eq('account_id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
  });
}

export function useBlocks() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: ['blocks', userId],
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_blocks');
      if (error) throw error;
      return data;
    },
  });
}

export function useModerationQueue() {
  return useQuery({
    queryKey: ['moderation'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('moderation_queue');
      if (error) throw error;
      return data;
    },
  });
}

export type ModerationCommand =
  | { type: 'block'; character: string }
  | { type: 'unblock'; character: string }
  | { type: 'report'; character: string; reason: Reason }
  | { type: 'decide'; character: string; action: 'hide' | 'restore' | 'dismiss' };

function send(command: ModerationCommand) {
  const client = requireSupabase();
  const p_character_id = command.character;
  switch (command.type) {
    case 'block':
      return client.rpc('block_player', { p_character_id });
    case 'unblock':
      return client.rpc('unblock_player', { p_character_id });
    case 'report':
      return client.rpc('report_player', { p_character_id, p_reason: command.reason });
    case 'decide':
      return client.rpc('moderate_character', { p_character_id, p_action: command.action });
  }
}

export function useModerationCommand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (command: ModerationCommand) => {
      const { error } = await send(command);
      if (error) throw error;
    },
    // Un blocage change ce que montrent les services et les demandes.
    onSettled: () => queryClient.invalidateQueries(),
  });
}

const ERRORS = [
  'already_reported',
  'too_many_reports',
  'own_character',
  'own_comment',
  'comment_not_found',
  'own_image',
  'image_not_found',
] as const;
export function moderationErrorKey(message: string | undefined) {
  return `moderation.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
