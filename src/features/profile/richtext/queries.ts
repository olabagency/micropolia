import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../../lib/supabase';
import { isRichDoc, type RichDoc } from './schema';

/** Contenu d'une image, en base64 : le propriétaire et les modérateurs toujours ; les autres une fois approuvée. */
export function useProfileImage(imageId: string) {
  return useQuery({
    queryKey: ['profile-image', imageId],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('profile_image_data', {
        p_image_id: imageId,
      });
      if (error) throw error;
      return data;
    },
  });
}

/** Document publié d'un citoyen, tel que le voient les autres (null : rien de publié ou invisible). */
export function usePublicDoc(characterId: string | undefined) {
  return useQuery({
    queryKey: ['public-doc', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('public_profile_doc', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return isRichDoc(data) ? data : null;
    },
  });
}

/** Brouillon, version publiée et texte brut de mon profil. */
export function useMyDoc(characterId: string | undefined) {
  return useQuery({
    queryKey: ['my-doc', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_profile_doc', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      const row = data[0];
      return {
        draft: isRichDoc(row?.draft_doc) ? (row.draft_doc as RichDoc) : null,
        published: isRichDoc(row?.doc) ? (row.doc as RichDoc) : null,
        draftBio: row?.draft_bio ?? '',
        bio: row?.bio ?? '',
      };
    },
  });
}

/** État de modération de mes images, par identifiant. */
export function useMyImages(characterId: string | undefined) {
  return useQuery({
    queryKey: ['my-images', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_profile_images', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return Object.fromEntries(data.map((row) => [row.id, row.status])) as Record<string, string>;
    },
  });
}

export function useSaveProfile(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { banner: string; mood: string | null; doc: RichDoc }) => {
      const { error } = await requireSupabase().rpc('save_profile', {
        p_character_id: characterId,
        p_banner: input.banner,
        p_mood: input.mood,
        p_doc: input.doc as never,
      });
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-doc', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['my-profile', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['my-images', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['public-doc'] }),
      ]),
  });
}

export function useUploadImage(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: string) => {
      const { data: id, error } = await requireSupabase().rpc('upload_profile_image', {
        p_character_id: characterId,
        p_data: data,
      });
      if (error) throw error;
      return id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-images', characterId] }),
  });
}

export function useImageQueue() {
  return useQuery({
    queryKey: ['image-queue'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('image_moderation_queue');
      if (error) throw error;
      return data;
    },
  });
}

export function useModerateImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { image: string; action: 'approve' | 'reject' }) => {
      const { error } = await requireSupabase().rpc('moderate_image', {
        p_image_id: input.image,
        p_action: input.action,
      });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries(),
  });
}

export function useInteractionTotals(characterId: string | undefined) {
  return useQuery({
    queryKey: ['interaction-totals', characterId],
    enabled: characterId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_interaction_totals', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data.map((row) => ({
        type: row.type,
        received: Number(row.received),
        sent: Number(row.sent),
      }));
    },
  });
}
