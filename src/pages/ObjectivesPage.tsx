import { Check, Medal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { StaggerItem, StaggerList } from '../components/motion/Stagger';
import { Card, ErrorMessage } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import { Progress } from '../features/citizenship/Progress';
import { useCitizenship } from '../features/citizenship/queries';
import { OBJECTIVE_LINKS } from '../features/citizenship/state';
import { formatSeen } from '../lib/cityDate';

/** Objectifs d'onboarding et niveau de citoyenneté. */
export function ObjectivesPage() {
  const { t } = useTranslation();
  const characterId = useMyCharacters().data?.[0]?.id;
  const state = useCitizenship(characterId);

  return (
    <div className="grid max-w-3xl gap-5">
      <header>
        <h1 className="page-banner">{t('citizenship.title')}</h1>
        <p className="mt-1 text-muted">{t('citizenship.intro')}</p>
      </header>
      {state.isError && <ErrorMessage>{t('citizenship.loadError')}</ErrorMessage>}
      {state.isPending && (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      )}
      {state.data && (
        <>
          <Card>
            <Progress state={state.data} />
          </Card>
          <StaggerList className="grid gap-3">
            {state.data.objectives.map((objective) => {
              const finished = objective.completed_at !== null;
              return (
                <StaggerItem key={objective.key}>
                  <Card>
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${finished ? 'bg-economie-tint text-economie-text' : 'bg-page text-muted'}`}
                      >
                        {finished ? (
                          <Check aria-hidden size={18} />
                        ) : (
                          <Medal aria-hidden size={18} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg break-words">
                          {t(`citizenship.objectives.${objective.key}.title`)}
                          <span className="sr-only">
                            {' '}
                            {t(finished ? 'citizenship.done' : 'citizenship.todo')}
                          </span>
                        </h2>
                        <p className="text-sm text-muted">
                          {t(`citizenship.objectives.${objective.key}.how`)}
                        </p>
                        {finished && (
                          <p className="mt-1 text-sm font-semibold text-economie-text">
                            {t('citizenship.doneOn', {
                              when: formatSeen(new Date(objective.completed_at!)),
                            })}
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${finished ? 'bg-social-tint text-social-text' : 'bg-page text-muted'}`}
                      >
                        {t(
                          objective.points > 1 ? 'citizenship.rewardOther' : 'citizenship.reward',
                          {
                            count: objective.points,
                          },
                        )}
                      </span>
                      {!finished && (
                        <Link
                          to={OBJECTIVE_LINKS[objective.key]}
                          className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-link underline"
                        >
                          {t('citizenship.go')}
                        </Link>
                      )}
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </>
      )}
    </div>
  );
}
