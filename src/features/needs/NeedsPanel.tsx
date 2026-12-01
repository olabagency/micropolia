import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bed,
  Droplet,
  Footprints,
  Heart,
  ShowerHead,
  Smile,
  Utensils,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { useNow } from '../../lib/useNow';
import {
  actionErrorKey,
  minutesLeft,
  parseState,
  type Action,
  type ActionKey,
  type Need,
  type NeedKey,
} from './state';
import { useEffectsText } from './useEffectsText';

const NEEDS: Record<NeedKey, { icon: LucideIcon; color: string }> = {
  energy: { icon: Zap, color: 'text-danger' },
  satiety: { icon: Utensils, color: 'text-pegre-text' },
  hygiene: { icon: Droplet, color: 'text-vie-text' },
  morale: { icon: Smile, color: 'text-social-text' },
  health: { icon: Heart, color: 'text-economie-text' },
};

const ACTIONS: Record<ActionKey, LucideIcon> = {
  nap: Bed,
  wash: ShowerHead,
  walk: Footprints,
};

export function NeedsPanel({ characterId }: { characterId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const now = useNow();
  const queryKey = ['character-state', characterId];
  const state = useQuery({
    queryKey,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('character_state', {
        p_character_id: characterId,
      });
      if (error) throw error;
      return parseState(data);
    },
  });
  const perform = useMutation({
    mutationFn: async (key: ActionKey) => {
      const { error } = await requireSupabase().rpc('perform_action', {
        p_character_id: characterId,
        p_action_key: key,
      });
      if (error) throw error;
    },
    // Même après un refus, on relit l'état réel.
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (!state.data) {
    return (
      <Card>
        {state.isError ? (
          <div className="grid gap-4">
            <ErrorMessage>{t('needs.loadError')}</ErrorMessage>
            <Button disabled={state.isFetching} onClick={() => void state.refetch()}>
              {t('common.retry')}
            </Button>
          </div>
        ) : (
          <p role="status" className="text-muted">
            {t('common.loading')}
          </p>
        )}
      </Card>
    );
  }

  const lowest = state.data.needs.filter((need) => need.low).sort((a, b) => a.value - b.value)[0];

  return (
    <div className="grid gap-5">
      <Card>
        <h2 className="text-xl">{t('needs.title')}</h2>
        {lowest && (
          <p role="status" className="mt-1 text-sm font-semibold text-danger">
            {t(`needs.low.${lowest.key}`)}
          </p>
        )}
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {state.data.needs.map((need) => (
            <Gauge key={need.key} need={need} />
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="text-xl">{t('needs.actionsTitle')}</h2>
        {perform.error && (
          <div className="mt-3">
            <ErrorMessage>{t(actionErrorKey(perform.error.message))}</ErrorMessage>
          </div>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {state.data.actions.map((action) => (
            <ActionItem
              key={action.key}
              action={action}
              // L'horloge locale ne doit pas retarder sur la dernière lecture.
              now={Math.max(now, state.dataUpdatedAt)}
              pending={perform.isPending}
              onClick={() => perform.mutate(action.key)}
            />
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function Gauge({ need }: { need: Need }) {
  const { t } = useTranslation();
  const { icon: Icon, color } = NEEDS[need.key];
  return (
    <li className="grid justify-items-center gap-1 text-center">
      <span className={`relative grid size-16 place-items-center ${color}`}>
        <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3.5" className="stroke-line" />
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${need.value} 100`}
            opacity={need.value === 0 ? 0 : 1}
          />
        </svg>
        <Icon aria-hidden size={22} />
      </span>
      <span className="text-sm font-semibold">{t(`needs.names.${need.key}`)}</span>
      <span className="text-sm text-muted">{need.value} %</span>
    </li>
  );
}

type ItemProps = { action: Action; now: number; pending: boolean; onClick: () => void };

function ActionItem({ action, now, pending, onClick }: ItemProps) {
  const { t } = useTranslation();
  const Icon = ACTIONS[action.key];
  const effectsText = useEffectsText();
  const minutes = action.available_at ? minutesLeft(action.available_at, now) : 0;
  const effects = effectsText(action.effects);
  const status = action.blocked_by
    ? t(`needs.blocked.${action.blocked_by}`)
    : minutes > 0
      ? t('needs.cooldown', { minutes })
      : null;

  return (
    <li>
      <button
        type="button"
        disabled={pending || status !== null}
        onClick={onClick}
        className="flex min-h-20 w-full items-center gap-3 rounded-control border border-field-line bg-field p-3 text-left disabled:border-line"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-control bg-vie-tint text-vie-text">
          <Icon aria-hidden size={22} />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold">{t(`needs.actions.${action.key}`)}</span>
          <span className="block text-sm text-muted">{effects}</span>
          {status && <span className="block text-sm font-semibold text-social-text">{status}</span>}
        </span>
      </button>
    </li>
  );
}
