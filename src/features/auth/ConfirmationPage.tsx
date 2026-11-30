import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CenteredPage } from '../../components/CenteredPage';
import { buttonStyles } from '../../components/ui';

/**
 * Retour du lien reçu par e-mail. Dans le navigateur de l'inscription, la
 * session s'ouvre seule et GuestOnly redirige vers l'accueil. Sur un autre
 * appareil, l'adresse est confirmée mais il faut encore se connecter.
 */
export function ConfirmationPage() {
  const { t } = useTranslation();
  const [failed] = useState(() =>
    [window.location.search, window.location.hash.slice(1)].some((part) =>
      new URLSearchParams(part).has('error'),
    ),
  );
  const result = failed ? 'error' : 'done';

  return (
    <CenteredPage title={t(`confirmation.${result}Title`)}>
      <p className="text-muted">{t(`confirmation.${result}Body`)}</p>
      <Link to="/connexion" className={buttonStyles.primary}>
        {t('checkEmail.toSignIn')}
      </Link>
    </CenteredPage>
  );
}
