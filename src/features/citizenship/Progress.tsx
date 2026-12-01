import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { percent, type CitizenshipState } from './state';

/** Niveau de citoyenneté et avancée vers le suivant ou vers le dernier. */
export function Progress({ state }: { state: CitizenshipState }) {
  const { t } = useTranslation();
  const value = percent(state);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-lg font-semibold">
          {t('citizenship.level', { name: t(`citizenship.levels.${state.level_key}`) })}
        </p>
        <p className="text-sm text-muted">
          {t('citizenship.points', { points: state.points, total: state.total_points })}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={t('citizenship.progress')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="h-3 overflow-hidden rounded-full bg-page"
      >
        <motion.div
          className="h-full rounded-full bg-brand"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
      <p className="text-sm text-muted">
        {state.next_level_key && state.next_min_points !== null
          ? t('citizenship.next', {
              count: state.next_min_points - state.points,
              name: t(`citizenship.levels.${state.next_level_key}`),
            })
          : t('citizenship.max')}
      </p>
    </div>
  );
}
