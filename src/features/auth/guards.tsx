import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet, useLocation } from 'react-router';
import { CenteredPage } from '../../components/CenteredPage';
import { LoadingPage } from '../../components/LoadingPage';
import { Button } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { LandingPage } from '../../pages/LandingPage';
import { useSession } from './session';
import { useSignOut } from './useSignOut';

/** Pages réservées aux visiteurs déconnectés. */
export function GuestOnly() {
  const session = useSession();
  if (session === undefined) return <LoadingPage />;
  return session ? <Navigate to="/" replace /> : <Outlet />;
}

/**
 * Pages de la cité : il faut une session et un compte avec attestation 18+.
 * C'est un confort d'affichage ; la vraie protection est côté serveur (RLS).
 */
export function MembersOnly() {
  const { t } = useTranslation();
  const session = useSession();
  const signOut = useSignOut();
  const { pathname } = useLocation();
  const userId = session?.user.id;
  const account = useQuery({
    queryKey: ['account', userId],
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('accounts')
        .select('id, adult_attested_at')
        .eq('id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (session === undefined) return <LoadingPage />;
  if (session === null) {
    // L'adresse principale présente le jeu ; les autres demandent de se connecter.
    return pathname === '/' ? <LandingPage /> : <Navigate to="/connexion" replace />;
  }
  if (account.isPending) return <LoadingPage />;
  if (account.data) return <Outlet />;

  const problem = account.isError ? 'error' : 'missing';
  return (
    <CenteredPage title={t(`account.${problem}Title`)}>
      <p className="text-muted">{t(`account.${problem}Body`)}</p>
      {account.isError && (
        <Button disabled={account.isFetching} onClick={() => void account.refetch()}>
          {t('common.retry')}
        </Button>
      )}
      <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        {t('common.signOut')}
      </Button>
    </CenteredPage>
  );
}
