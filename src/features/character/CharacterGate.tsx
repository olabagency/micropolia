import { useTranslation } from 'react-i18next';
import { Navigate, Outlet } from 'react-router';
import { CenteredPage } from '../../components/CenteredPage';
import { LoadingPage } from '../../components/LoadingPage';
import { Button } from '../../components/ui';
import { useSignOut } from '../auth/useSignOut';
import { useMyCharacters } from './queries';

/**
 * `required` : la cité demande un personnage.
 * `missing` : la création n'est ouverte qu'à un compte sans personnage.
 */
export function CharacterGate({ mode }: { mode: 'required' | 'missing' }) {
  const { t } = useTranslation();
  const characters = useMyCharacters();
  const signOut = useSignOut();

  if (characters.isPending) return <LoadingPage />;
  if (!characters.data) {
    return (
      <CenteredPage title={t('character.loadErrorTitle')}>
        <p className="text-muted">{t('account.errorBody')}</p>
        <Button disabled={characters.isFetching} onClick={() => void characters.refetch()}>
          {t('common.retry')}
        </Button>
        <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
          {t('common.signOut')}
        </Button>
      </CenteredPage>
    );
  }
  const hasCharacter = characters.data.length > 0;
  if (mode === 'required' && !hasCharacter) return <Navigate to="/creation" replace />;
  if (mode === 'missing' && hasCharacter) return <Navigate to="/" replace />;
  return <Outlet />;
}
