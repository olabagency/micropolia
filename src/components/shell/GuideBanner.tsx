import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Illustration } from '../art/Illustration';
import { useMyCharacters } from '../../features/character/queries';
import { useCitizenship } from '../../features/citizenship/queries';
import { OBJECTIVE_LINKS, remaining } from '../../features/citizenship/state';
import { useNow } from '../../lib/useNow';

const TIPS = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'] as const;

function Bubble({ children, tail }: { children: React.ReactNode; tail: 'left' | 'right' }) {
  return (
    <div className="relative rounded-3xl border-2 border-line bg-card p-4 shadow-[0_4px_0_0_var(--line)]">
      <span
        aria-hidden
        className={`absolute bottom-6 hidden size-4 rotate-45 border-line bg-card sm:block ${tail === 'left' ? '-left-2 border-b-2 border-l-2' : '-right-2 border-t-2 border-r-2'}`}
      />
      {children}
    </div>
  );
}

/** Accueil : le guide annonce le rang et le prochain objectif, la mascotte donne une astuce du jour. */
export function GuideBanner() {
  const { t } = useTranslation();
  const characterId = useMyCharacters().data?.[0]?.id;
  const state = useCitizenship(characterId).data;
  const next = state ? remaining(state)[0] : undefined;
  const tip = TIPS[new Date(useNow()).getDate() % TIPS.length]!;

  return (
    <section
      aria-label={t('guide.label')}
      className="grid items-end gap-3 sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto]"
    >
      <Illustration name="guide" className="mx-auto h-36 w-auto sm:h-48" />
      <div className="grid gap-3">
        <Bubble tail="left">
          {state ? (
            <>
              <p className="text-lg font-bold">
                {t('guide.rank', { name: t(`citizenship.levels.${state.level_key}`) })}
              </p>
              {next ? (
                <>
                  <p className="mt-1 text-sm font-semibold">{t('guide.next')}</p>
                  <p className="mt-1 italic">
                    <b>{t(`citizenship.objectives.${next.key}.title`)}.</b>{' '}
                    {t(`citizenship.objectives.${next.key}.how`)}
                  </p>
                  <Link
                    to={OBJECTIVE_LINKS[next.key]}
                    className="mt-2 inline-flex min-h-11 items-center font-semibold text-link underline"
                  >
                    {t('citizenship.go')}
                  </Link>
                </>
              ) : (
                <p className="mt-1">{t('guide.allDone')}</p>
              )}
            </>
          ) : (
            <p className="text-muted">{t('common.loading')}</p>
          )}
        </Bubble>
        <div className="lg:hidden">
          <Bubble tail="left">
            <p className="text-sm italic">{t(`guide.tips.${tip}`)}</p>
          </Bubble>
        </div>
      </div>
      <div className="hidden items-end gap-2 lg:flex">
        <Bubble tail="right">
          <p className="max-w-56 text-sm italic">{t(`guide.tips.${tip}`)}</p>
        </Bubble>
        <Illustration name="mascot" className="h-36 w-auto" />
      </div>
    </section>
  );
}
