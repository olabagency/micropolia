import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { Category, JournalEntry, Summary } from './describe';

export const PAGE_SIZE = 30;

/** Entrées du journal, par pages, de la plus récente à la plus ancienne. */
export function useJournal(characterId: string | undefined, category: Category | null) {
  return useInfiniteQuery({
    queryKey: ['journal', characterId, category],
    enabled: characterId !== undefined,
    initialPageParam: null as number | null,
    refetchInterval: 60_000,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await requireSupabase().rpc('my_journal', {
        p_character_id: characterId!,
        p_before: pageParam ?? undefined,
        p_limit: PAGE_SIZE,
        p_category: category ?? undefined,
      });
      if (error) throw error;
      return data as JournalEntry[];
    },
    getNextPageParam: (last) => (last.length === PAGE_SIZE ? last[last.length - 1]!.id : undefined),
  });
}

export function useJournalSummary(characterId: string | undefined) {
  return useQuery({
    queryKey: ['journal-summary', characterId],
    enabled: characterId !== undefined,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('journal_summary', {
        p_character_id: characterId!,
      });
      if (error) throw error;
      return data as unknown as Summary;
    },
  });
}

export function useJournalCommand(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      command: { type: 'add'; body: string } | { type: 'delete'; entry: number },
    ) => {
      const client = requireSupabase();
      const { error } =
        command.type === 'add'
          ? await client.rpc('add_journal_note', {
              p_character_id: characterId,
              p_body: command.body,
            })
          : await client.rpc('delete_journal_note', {
              p_character_id: characterId,
              p_entry_id: command.entry,
            });
      if (error) throw error;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['journal'] }),
        queryClient.invalidateQueries({ queryKey: ['journal-summary'] }),
      ]),
  });
}

const ERRORS = ['text_empty', 'text_too_long', 'text_not_allowed', 'too_many_notes'] as const;
export function journalErrorKey(message: string | undefined) {
  return `journal.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
