import { useTranslation } from 'react-i18next';
import { Link, Route, Routes } from 'react-router';
import { AppShell } from './components/AppShell';
import { CenteredPage } from './components/CenteredPage';
import { buttonStyles } from './components/ui';
import { CheckEmailPage } from './features/auth/CheckEmailPage';
import { ConfirmationPage } from './features/auth/ConfirmationPage';
import { GuestOnly, MembersOnly } from './features/auth/guards';
import { SessionProvider } from './features/auth/SessionProvider';
import { SignInPage } from './features/auth/SignInPage';
import { SignUpPage } from './features/auth/SignUpPage';
import { supabase } from './lib/supabase';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';

export function App() {
  const { t } = useTranslation();
  if (!supabase) {
    return (
      <CenteredPage title={t('config.title')}>
        <p className="text-muted">{t('config.body')}</p>
      </CenteredPage>
    );
  }

  return (
    <SessionProvider>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/connexion" element={<SignInPage />} />
          <Route path="/inscription" element={<SignUpPage />} />
          <Route path="/verifier-email" element={<CheckEmailPage />} />
          <Route path="/auth/confirmation" element={<ConfirmationPage />} />
        </Route>
        <Route element={<MembersOnly />}>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SessionProvider>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <CenteredPage title={t('notFound.title')}>
      <Link to="/" className={buttonStyles.primary}>
        {t('notFound.link')}
      </Link>
    </CenteredPage>
  );
}
