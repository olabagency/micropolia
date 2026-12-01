import { Crown, Shield, Sprout, Star, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TONES, type Domain } from '../city/places';
import type { LevelKey } from './state';

/** Chaque rang a sa couleur (jetons de domaine, donc lisibles en clair et en sombre) et son icône. */
export const RANKS: Record<LevelKey, { icon: LucideIcon; domain: Domain }> = {
  newcomer: { icon: Sprout, domain: 'vie' },
  resident: { icon: Star, domain: 'economie' },
  citizen: { icon: Shield, domain: 'politique' },
  notable: { icon: Crown, domain: 'social' },
};

/** Pastille de rang : icône, nom et couleur du rang. */
export function RankBadge({ level, className = '' }: { level: LevelKey; className?: string }) {
  const { t } = useTranslation();
  const { icon: Icon, domain } = RANKS[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${TONES[domain]} ${className}`}
    >
      <Icon aria-hidden size={16} />
      {t(`citizenship.levels.${level}`)}
    </span>
  );
}
