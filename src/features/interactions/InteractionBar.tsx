import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '../../components/ui';
import PulseHeart from '../../components/react-bits/PulseHeart';
import { useNow } from '../../lib/useNow';
import { ICONS, isInteraction, type InteractionKey } from './catalog';
import { interactionErrorKey, useInteractionState, useSendInteraction } from './queries';

type Props = { myCharacterId: string; otherId: string };

/**
 * Gestes amicaux envers un citoyen. Un geste rempli veut dire « déjà fait » : il se rouvre à la
 * fin de son délai. Le nombre est celui des gestes de ce type que le citoyen a reçus.
 */
export function InteractionBar({ myCharacterId, otherId }: Props) {
  const { t } = useTranslation();
  const state = useInteractionState(myCharacterId, otherId);
  const send = useSendInteraction(myCharacterId, otherId);
  // L'horloge locale ne doit pas retarder sur la dernière lecture du serveur.
  const now = Math.max(useNow(), state.dataUpdatedAt);
  // Gestes envoyés dont le serveur n'a pas encore confirmé l'état, et reprise après un refus.
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [resets, setResets] = useState(0);

  if (state.isError) return <ErrorMessage>{t('interactions.loadError')}</ErrorMessage>;
  if (!state.data) {
    return (
      <p role="status" className="text-sm text-muted">
        {t('common.loading')}
      </p>
    );
  }
  // Le serveur ne répond rien si ce citoyen n'est plus visible (blocage, masquage).
  if (state.data.length === 0) return null;
  const closed = state.data.some((row) => !row.open);

  function press(type: InteractionKey) {
    setPending((current) => new Set(current).add(type));
    send.mutate(type, {
      onError: () => setResets((n) => n + 1),
      onSettled: () =>
        setPending((current) => {
          const next = new Set(current);
          next.delete(type);
          return next;
        }),
    });
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold">{t('interactions.title')}</p>
      {closed && <p className="text-sm text-muted">{t('interactions.closed')}</p>}
      {send.error && <ErrorMessage>{t(interactionErrorKey(send.error.message))}</ErrorMessage>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {state.data
          .filter((row) => isInteraction(row.type))
          .map((row) => {
            const type = row.type as InteractionKey;
            const waiting = row.available_at ? Date.parse(row.available_at) > now : false;
            const liked = waiting || pending.has(type);
            const minutes = row.available_at
              ? Math.max(1, Math.ceil((Date.parse(row.available_at) - now) / 60_000))
              : 0;
            return (
              <li key={`${type}-${resets}`} className="flex items-center gap-3">
                <PulseHeart
                  liked={liked}
                  count={row.total}
                  icon={ICONS[type]}
                  size={26}
                  corner={26}
                  label={t(`interactions.types.${type}.name`)}
                  disabled={closed || liked}
                  pillColor="var(--card)"
                  idleColor="var(--muted)"
                  likedColor="var(--famille-strong)"
                  textColor="var(--ink)"
                  onChange={(next) => next && press(type)}
                />
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold break-words">
                    {t(`interactions.types.${type}.name`)}
                  </span>
                  {waiting && (
                    <span className="block text-muted">{t('interactions.again', { minutes })}</span>
                  )}
                </span>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
