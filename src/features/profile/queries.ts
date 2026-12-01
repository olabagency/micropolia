import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';

export function usePublicProfile(characterId: string | undefined) {
  return useQuery({
    queryKey: ['profile', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('public_profile', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data[0] ?? null;
    },
  });
}

export function useMyProfile(characterId: string | undefined) {
  return useQuery({
    queryKey: ['my-profile', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_profile', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data[0]!;
    },
  });
}

export function useProfileComments(profileId: string | undefined) {
  return useQuery({
    queryKey: ['comments', profileId],
    enabled: profileId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('profile_comments_for', {
        p_profile_id: profileId!,
      });
      if (error) throw error;
      return data;
    },
  });
}

export type ProfileCommand =
  | { type: 'save'; banner: string; mood: string | null; bio: string }
  | { type: 'publish' }
  | { type: 'comments_open'; open: boolean }
  | { type: 'comment'; profile: string; body: string }
  | { type: 'decide'; comment: number; action: 'approve' | 'reject' | 'delete' }
  | { type: 'delete_comment'; comment: number }
  | { type: 'report_comment'; comment: number; reason: 'behaviour' | 'underage' | 'other' };

function send(characterId: string, command: ProfileCommand) {
  const client = requireSupabase();
  const p_character_id = characterId;
  switch (command.type) {
    case 'save':
      return client.rpc('save_profile_draft', {
        p_character_id,
        p_banner: command.banner,
        p_mood: command.mood,
        p_bio: command.bio,
      });
    case 'publish':
      return client.rpc('publish_profile', { p_character_id });
    case 'comments_open':
      return client.rpc('set_comments_open', { p_character_id, p_open: command.open });
    case 'comment':
      return client.rpc('post_comment', {
        p_author_id: characterId,
        p_profile_id: command.profile,
        p_body: command.body,
      });
    case 'decide':
      return client.rpc('decide_comment', {
        p_character_id,
        p_comment_id: command.comment,
        p_action: command.action,
      });
    case 'delete_comment':
      return client.rpc('delete_comment', {
        p_author_id: characterId,
        p_comment_id: command.comment,
      });
    case 'report_comment':
      return client.rpc('report_comment', {
        p_comment_id: command.comment,
        p_reason: command.reason,
      });
  }
}

export function useProfileCommand(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (command: ProfileCommand) => {
      const { error } = await send(characterId, command);
      if (error) throw error;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: ['my-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['comments'] }),
        queryClient.invalidateQueries({ queryKey: ['citizenship'] }),
      ]),
  });
}

export function useCommentQueue() {
  return useQuery({
    queryKey: ['comment-queue'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('comment_moderation_queue');
      if (error) throw error;
      return data;
    },
  });
}

export function useCommentModeration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { comment: number; action: 'hide' | 'restore' | 'dismiss' }) => {
      const { error } = await requireSupabase().rpc('moderate_comment', {
        p_comment_id: input.comment,
        p_action: input.action,
      });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries(),
  });
}

const ERRORS = [
  'text_not_allowed',
  'text_too_long',
  'text_empty',
  'invalid_choice',
  'invalid_doc',
  'doc_too_large',
  'too_many_images',
  'image_not_found',
  'no_draft',
  'comments_closed',
  'own_profile',
  'player_not_found',
  'too_many_comments',
  'too_many_pending',
  'comment_not_found',
  'already_reported',
  'too_many_reports',
  'own_comment',
] as const;
export function profileErrorKey(message: string | undefined) {
  return `profile.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
