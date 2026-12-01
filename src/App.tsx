import { useTranslation } from 'react-i18next';
import { Link, Navigate, Route, Routes } from 'react-router';
import { AppShell } from './components/AppShell';
import { CenteredPage } from './components/CenteredPage';
import { buttonStyles } from './components/ui';
import { CheckEmailPage } from './features/auth/CheckEmailPage';
import { ConfirmationPage } from './features/auth/ConfirmationPage';
import { GuestOnly, MembersOnly } from './features/auth/guards';
import { SessionProvider } from './features/auth/SessionProvider';
import { SignInPage } from './features/auth/SignInPage';
import { SignUpPage } from './features/auth/SignUpPage';
import { CharacterCreationPage } from './features/character/CharacterCreationPage';
import { CharacterGate } from './features/character/CharacterGate';
import { supabase } from './lib/supabase';
import { HomeLifePage } from './pages/HomeLifePage';
import { HomePage } from './pages/HomePage';
import { ModerationPage } from './pages/ModerationPage';
import { BankPage } from './pages/BankPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { BagPage } from './pages/BagPage';
import { CityPage } from './pages/CityPage';
import { FaqPage } from './pages/FaqPage';
import { HospitalPage } from './pages/HospitalPage';
import { JobPage } from './pages/JobPage';
import { JournalPage } from './pages/JournalPage';
import { ObjectivesPage } from './pages/ObjectivesPage';
import { PlacePage } from './pages/PlacePage';
import { PreviewPlacePage } from './pages/PreviewPlacePage';
import { ComaPage, ComaPreviewPage } from './pages/ComaPage';
import { ProfileHubPage } from './pages/ProfileHubPage';
import { ProfilePage } from './pages/ProfilePage';
import { ServicesPage } from './pages/ServicesPage';
import { SoonPage } from './pages/SoonPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShopPage } from './pages/ShopPage';
import { WorkPage } from './pages/WorkPage';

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
          <Route element={<CharacterGate mode="missing" />}>
            <Route path="/creation" element={<CharacterCreationPage />} />
          </Route>
          <Route element={<CharacterGate mode="required" />}>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="/logement" element={<HomeLifePage />} />
              <Route path="/travail" element={<WorkPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/centre-commercial" element={<ShopPage />} />
              <Route path="/boutique" element={<Navigate to="/centre-commercial" replace />} />
              <Route path="/messages" element={<SoonPage page="messages" />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/objectifs" element={<ObjectivesPage />} />
              <Route path="/succes" element={<AchievementsPage />} />
              <Route path="/sac" element={<BagPage />} />
              <Route path="/famille" element={<SoonPage page="family" />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/plan" element={<CityPage />} />
              <Route path="/banque" element={<BankPage />} />
              <Route path="/hopital" element={<HospitalPage />} />
              <Route path="/universite" element={<PreviewPlacePage placeKey="university" />} />
              <Route path="/presse" element={<PreviewPlacePage placeKey="press" />} />
              <Route path="/mairie" element={<PreviewPlacePage placeKey="cityHall" />} />
              <Route path="/justice" element={<PreviewPlacePage placeKey="court" />} />
              <Route path="/docks" element={<PreviewPlacePage placeKey="docks" />} />
              <Route path="/place" element={<PlacePage />} />
              <Route path="/metier/:id" element={<JobPage />} />
              <Route path="/profil" element={<ProfileHubPage />} />
              <Route path="/profil/:id" element={<ProfilePage />} />
              <Route path="/coma" element={<ComaPage />} />
              <Route path="/apercu-coma" element={<ComaPreviewPage />} />
              <Route path="/moderation" element={<ModerationPage />} />
            </Route>
            {/* Une page unique, sans menu latéral. */}
            <Route path="/parametres" element={<SettingsPage />} />
            <Route path="/menu" element={<Navigate to="/parametres" replace />} />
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
