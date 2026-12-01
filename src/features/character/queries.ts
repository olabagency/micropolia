import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { useSession } from '../auth/session';

export const charactersKey = (userId: string | undefined) => ['characters', userId];

export function useMyCharacters() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: charactersKey(userId),
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_characters');
      if (error) throw error;
      return data;
    },
  });
}

/** Vrai si le personnage du joueur est dans le coma : le jeu est alors verrouillé. */
export function useInComa() {
  return useMyCharacters().data?.[0]?.status === 'coma';
}
