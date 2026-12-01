import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AnimatedNumber } from '../../components/motion/AnimatedNumber';
import { AvatarImage } from '../character/AvatarImage';
import { parseAvatar } from '../character/avatar';
import { useMyCharacters } from '../character/queries';
import { useEconomy } from '../economy/queries';
import { formatMoney } from '../economy/state';
import { useCitizenship } from './queries';
import { RANKS, RankBadge } from './ranks';

/** Avancée vers le rang suivant, de 0 à 100 ; 100 au dernier rang. */
export function rankProgress(points: number, nextMin: number | null): number {
  if (nextMin === null || nextMin <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((points / nextMin) * 100)));
}

function useHud() {
  const character = useMyCharacters().data?.[0];
  const citizenship = useCitizenship(character?.id).data;
  const wealth = useEconomy(character?.id ?? '').data;
  return { character, citizenship, wealth };
}

/** Tableau de bord du joueur, en haut de la barre latérale : portrait, rang, progression, argent. */
export function SidebarHud() {
  const { t } = useTranslation();
  const { character, citizenship, wealth } = useHud();
  if (!character) return null;
  const rank = citizenship ? RANKS[citizenship.level_key] : RANKS.newcomer;
  const value = citizenship ? rankProgress(citizenship.points, citizenship.next_min_points) : 0;

  return (
    <Link
      to="/objectifs"
      aria-label={t('hud.open')}
      className="mb-5 grid gap-3 rounded-card bg-page p-3 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span
          className="grid shrink-0 place-items-center rounded-full p-1"
          style={{ background: `var(--${rank.domain}-strong)` }}
        >
          <AvatarImage
            avatar={parseAvatar(character.avatar)}
            view="face"
            className="size-12 rounded-full"
          />
        </span>
        <div className="min-w-0">
          <p className="font-title leading-tight font-extrabold break-words text-heading">
            {character.first_name}
          </p>
          {citizenship && (
            <RankBadge level={citizenship.level_key} className="mt-1 !px-2 !py-0.5 !text-xs" />
          )}
        </div>
      </div>
      {citizenship && (
        <div className="grid gap-1">
          <div
            role="progressbar"
            aria-label={t('hud.progress')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value}
            className="h-2.5 overflow-hidden rounded-full bg-card"
          >
            <motion.div
              className="h-full rounded-full"
              style={{ background: `var(--${rank.domain}-strong)` }}
              initial={{ width: 0 }}
              animate={{ width: `${value}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>
          <p className="text-xs text-muted">
            {citizenship.next_level_key
              ? t('hud.toNext', {
                  count: (citizenship.next_min_points ?? 0) - citizenship.points,
                  name: t(`citizenship.levels.${citizenship.next_level_key}`),
                })
              : t('hud.maxed')}
          </p>
        </div>
      )}
      {wealth && (
        <p className="text-sm font-semibold text-economie-text">
          <AnimatedNumber value={wealth.balance_cents} format={formatMoney} />
        </p>
      )}
    </Link>
  );
}

/** Version réduite pour la barre du haut sur petit écran : portrait cerclé de la couleur du rang. */
export function CompactHud() {
  const { t } = useTranslation();
  const { character, citizenship } = useHud();
  if (!character) return null;
  const rank = citizenship ? RANKS[citizenship.level_key] : RANKS.newcomer;
  return (
    <Link
      to="/objectifs"
      aria-label={t('hud.open')}
      className="grid size-11 shrink-0 place-items-center rounded-full"
      style={{ background: `var(--${rank.domain}-strong)` }}
    >
      <AvatarImage
        avatar={parseAvatar(character.avatar)}
        view="face"
        className="size-9 rounded-full"
      />
    </Link>
  );
}
