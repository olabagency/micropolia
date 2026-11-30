import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation } from 'react-router';
import { CenteredPage } from '../../components/CenteredPage';
import { buttonStyles } from '../../components/ui';
import { ResendConfirmation } from './ResendConfirmation';

export function CheckEmailPage() {
  const { t } = useTranslation();
  // L'adresse passe par l'état de navigation, jamais par l'URL.
  const email = (useLocation().state as { email?: unknown } | null)?.email;
  if (typeof email !== 'string') return <Navigate to="/connexion" replace />;

  return (
    <CenteredPage title={t('checkEmail.title')}>
      <p className="font-semibold break-words">{email}</p>
      <p className="text-muted">{t('checkEmail.body')}</p>
      <ResendConfirmation email={email} />
      <Link to="/connexion" className={buttonStyles.primary}>
        {t('checkEmail.toSignIn')}
      </Link>
    </CenteredPage>
  );
}
