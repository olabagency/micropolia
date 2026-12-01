import { useTranslation } from 'react-i18next';
import { SAMPLE_SUMMARY } from '../features/coma/coma';
import { ComaView } from '../features/coma/ComaView';
import { useComaState, useReleaseSoul } from '../features/coma/queries';
import { useMyCharacters } from '../features/character/queries';
import { ErrorMessage } from '../components/ui';

const RELEASE_ERRORS = ['confirmation_mismatch', 'character_not_found'] as const;

/** Page affichée à la place du jeu quand le personnage est dans le coma. */
export function ComaPage() {
  const { t } = useTranslation();
  const character = useMyCharacters().data?.[0];
  const state = useComaState(character?.status === 'coma' ? character.id : undefined);
  const release = useReleaseSoul(character?.id ?? '');
  if (!character) return null;
  if (!state.data) {
    return state.isError ? (
      <ErrorMessage>{t('coma.loadError')}</ErrorMessage>
    ) : (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }
  const code = release.error?.message;
  return (
    <ComaView
      summary={state.data}
      releasing={release.isPending}
      error={
        release.error
          ? t(
              `coma.errors.${RELEASE_ERRORS.find((e) => e === code) ?? 'unknown'}` as 'coma.errors.unknown',
            )
          : null
      }
      onRelease={(confirmation) => release.mutate(confirmation)}
    />
  );
}

/** Aperçu de la page, avec des données d'exemple : rien n'est envoyé. */
export function ComaPreviewPage() {
  return <ComaView summary={SAMPLE_SUMMARY} preview />;
}
