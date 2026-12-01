import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { isKnownService, parseEconomy, type ItemKey, type JobKey, type Service } from './state';

export function useServices(characterId: string) {
  return useQuery({
    queryKey: ['services', characterId],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('available_services', {
        p_buyer_id: characterId,
      });
      if (error) throw error;
      return (data as unknown as Service[]).filter(isKnownService);
    },
  });
}

/** Demandes reçues en attente. Relues souvent : elles font clignoter « Travail ». */
export function useIncomingRequests(characterId: string | undefined) {
  return useQuery({
    queryKey: ['incoming', characterId],
    enabled: characterId !== undefined,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('incoming_requests', {
        p_provider_id: characterId!,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useSentRequests(characterId: string) {
  return useQuery({
    queryKey: ['sent', characterId],
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_service_requests', {
        p_buyer_id: characterId,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useMySales(characterId: string) {
  return useQuery({
    queryKey: ['sales', characterId],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_sales', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useEconomy(characterId: string) {
  return useQuery({
    queryKey: ['economy', characterId],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('economy_state', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return parseEconomy(data);
    },
  });
}

export type EconomyCommand =
  | { type: 'take_job'; job: JobKey }
  | { type: 'set_service_open'; open: boolean }
  | { type: 'request_service'; provider: string; job: JobKey; price: number }
  | { type: 'cancel_request'; request: number }
  | { type: 'answer_request'; request: number; accept: boolean }
  | { type: 'buy_item'; item: ItemKey; price: number }
  | { type: 'use_item'; item: ItemKey };

function send(characterId: string, command: EconomyCommand) {
  const client = requireSupabase();
  const p_character_id = characterId;
  switch (command.type) {
    case 'take_job':
      return client.rpc('take_job', { p_character_id, p_job_key: command.job });
    case 'set_service_open':
      return client.rpc('set_service_open', { p_character_id, p_open: command.open });
    case 'request_service':
      return client.rpc('request_service', {
        p_buyer_id: characterId,
        p_provider_id: command.provider,
        p_expected_job: command.job,
        p_expected_price: command.price,
      });
    case 'cancel_request':
      return client.rpc('cancel_service_request', {
        p_buyer_id: characterId,
        p_request_id: command.request,
      });
    case 'answer_request':
      return client.rpc('answer_service_request', {
        p_provider_id: characterId,
        p_request_id: command.request,
        p_accept: command.accept,
      });
    case 'buy_item':
      return client.rpc('buy_item', {
        p_character_id,
        p_item_key: command.item,
        p_expected_price: command.price,
      });
    case 'use_item':
      return client.rpc('use_item', { p_character_id, p_item_key: command.item });
  }
}

export function useEconomyCommand(characterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (command: EconomyCommand) => {
      const { error } = await send(characterId, command);
      if (error) throw error;
    },
    // Même après un refus, on relit l'argent, le sac, les besoins et les demandes.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['incoming', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['sent', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['sales', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['economy', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['services', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['character-state', characterId] }),
        queryClient.invalidateQueries({ queryKey: ['citizenship'] }),
      ]),
  });
}
