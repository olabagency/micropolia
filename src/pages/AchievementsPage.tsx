import { Award, Lock, Medal as MedalIcon, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StaggerItem, StaggerList } from '../components/motion/Stagger';
import { Card, ErrorMessage } from '../components/ui';
import { useAchievements } from '../features/achievements/queries';
import {
  MONEY_ACHIEVEMENTS,
  isAchievement,
  medalPercent,
  type Tier,
} from '../features/achievements/state';
import { useMyCharacters } from '../features/character/queries';
import { formatMoney } from '../features/economy/state';
import { formatSeen } from '../lib/cityDate';

const TIER_STYLE: Record<Tier, { icon: typeof MedalIcon; tone: string }> = {
  bronze: { icon: MedalIcon, tone: 'bg-pegre-tint text-pegre-text' },
  silver: { icon: Award, tone: 'bg-vie-tint text-vie-text' },
  gold: { icon: Trophy, tone: 'bg-social-tint text-social-text' },
};

/** Succès : des médailles de bronze, d'argent et d'or, gagnées en jouant. Aucune récompense en argent. */
export function AchievementsPage() {
  const { t } = useTranslation();
  const characterId = useMyCharacters().data?.[0]?.id;
  const state = useAchievements(characterId);

  return (
    <div className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="page-banner">{t('achievements.title')}</h1>
        <p className="mt-2 text-muted">{t('achievements.intro')}</p>
        {state.data && (
          <p className="font-semibold">
            {t('achievements.count', { unlocked: state.data.unlocked, total: state.data.total })}
          </p>
        )}
      </header>
      {state.isError && <ErrorMessage>{t('achievements.loadError')}</ErrorMessage>}
      {state.isPending && (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      )}
      {state.data && (
        <StaggerList className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {state.data.achievements
            .filter((medal) => isAchievement(medal.key))
            .map((medal) => {
              const done = medal.unlocked_at !== null;
              const { icon: Icon, tone } = TIER_STYLE[medal.tier];
              const money = MONEY_ACHIEVEMENTS.includes(medal.key);
              const show = (n: number) => (money ? formatMoney(n) : String(n));
              const percent = medalPercent(medal);
              return (
                <StaggerItem key={medal.key}>
                  <Card>
                    <div className="grid gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={`grid size-14 shrink-0 place-items-center rounded-full border-2 border-line ${done ? tone : 'bg-page text-muted'}`}
                        >
                          {done ? <Icon aria-hidden size={28} /> : <Lock aria-hidden size={24} />}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-lg break-words">
                            {t(`achievements.items.${medal.key}.name`)}
                            <span className="sr-only">
                              {' '}
                              {t(done ? 'achievements.unlocked' : 'achievements.locked')}
                            </span>
                          </h2>
                          <p className="text-sm text-muted">
                            {t(`achievements.items.${medal.key}.how`)}
                          </p>
                        </div>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={t(`achievements.items.${medal.key}.name`)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                        className="h-2.5 overflow-hidden rounded-full bg-page"
                      >
                        <div
                          className={`h-full rounded-full ${done ? 'bg-economie' : 'bg-brand'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <p className="flex flex-wrap justify-between gap-2 text-sm">
                        <span className="font-semibold">
                          {show(medal.value)} / {show(medal.target)}
                        </span>
                        <span className="text-muted">
                          {done
                            ? t('achievements.on', {
                                when: formatSeen(new Date(medal.unlocked_at!)),
                              })
                            : t(`achievements.tiers.${medal.tier}`)}
                        </span>
                      </p>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
        </StaggerList>
      )}
    </div>
  );
}
