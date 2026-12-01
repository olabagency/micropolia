import { PartyPopper, Star, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMyCharacters } from '../character/queries';
import { useCitizenship } from './queries';
import { diffProgress, readSeen, writeSeen, type LevelKey, type ObjectiveKey } from './state';

type Toast =
  | { id: number; kind: 'objective'; key: ObjectiveKey }
  | { id: number; kind: 'level'; key: LevelKey };

const COLORS = ['economie', 'social', 'famille', 'vie', 'politique'] as const;
let counter = 0;

/** Petites étoiles de confettis qui jaillissent puis retombent. Rien sans « moins d'animations ». */
function Confetti() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-0">
      {Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const distance = 70 + (i % 4) * 22;
        return (
          <motion.span
            key={i}
            className="absolute size-2 rounded-sm"
            style={{ background: `var(--${COLORS[i % COLORS.length]}-strong)`, left: '50%' }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance + 30,
              opacity: 0,
              rotate: 180 + i * 40,
              scale: 0.6,
            }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />
        );
      })}
    </span>
  );
}

/**
 * Fête ce qui vient d'arriver : objectif accompli, nouveau rang. Se souvient de ce qui a déjà
 * été fêté dans le navigateur, pour ne jamais recommencer ni fêter l'historique à la première visite.
 */
export function Celebrations() {
  const { t } = useTranslation();
  const characterId = useMyCharacters().data?.[0]?.id;
  const state = useCitizenship(characterId).data;
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    if (!characterId || !state) return;
    const progress = diffProgress(readSeen(characterId), state);
    const fresh: Toast[] = [
      ...progress.objectives.map((key) => ({ id: ++counter, kind: 'objective' as const, key })),
      ...(progress.level ? [{ id: ++counter, kind: 'level' as const, key: progress.level }] : []),
    ];
    // Tout se fait dans le minuteur : l'état ne change pas pendant l'effet, et la mémoire de ce
    // qui a été fêté n'est écrite qu'au moment de fêter (un effet rejoué ne perd rien).
    const timer = window.setTimeout(() => {
      writeSeen(characterId, progress.seen);
      if (fresh.length > 0) setToasts((current) => [...current, ...fresh]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [characterId, state]);

  const close = useCallback(
    (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)),
    [],
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-40 grid justify-items-center gap-2 px-4 lg:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onClose={close}>
            {toast.kind === 'level' ? (
              <>
                <p className="text-sm font-semibold">{t('celebrate.levelTitle')}</p>
                <p className="text-lg font-extrabold">{t(`citizenship.levels.${toast.key}`)}</p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold">{t('celebrate.objectiveTitle')}</p>
                <p className="font-bold">{t(`citizenship.objectives.${toast.key}.title`)}</p>
              </>
            )}
          </ToastCard>
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastCard({
  toast,
  onClose,
  children,
}: {
  toast: Toast;
  onClose: (id: number) => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const level = toast.kind === 'level';
  useEffect(() => {
    const timer = window.setTimeout(() => onClose(toast.id), level ? 8000 : 6000);
    return () => window.clearTimeout(timer);
  }, [toast.id, level, onClose]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="pointer-events-auto relative flex w-full max-w-sm items-center gap-3 rounded-card bg-brand p-4 text-white shadow-card"
    >
      {level && <Confetti />}
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/20">
        {level ? <PartyPopper aria-hidden size={22} /> : <Star aria-hidden size={22} />}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        aria-label={t('celebrate.close')}
        onClick={() => onClose(toast.id)}
        className="grid size-11 shrink-0 place-items-center rounded-control"
      >
        <X aria-hidden size={18} />
      </button>
    </motion.div>
  );
}
