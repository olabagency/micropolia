import {
  Briefcase,
  Building2,
  Crown,
  HandCoins,
  Heart,
  Home,
  ShieldAlert,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Skyline } from '../components/AuthLayout';
import { Logo } from '../components/Logo';
import { Card } from '../components/ui';
import { ThemePicker } from '../features/theme/ThemePicker';

const NOW = [
  { key: 'work', icon: Briefcase, tone: 'bg-economie-tint text-economie-text' },
  { key: 'services', icon: HandCoins, tone: 'bg-social-tint text-social-text' },
  { key: 'avatar', icon: UserRound, tone: 'bg-memoire-tint text-memoire-text' },
  { key: 'needs', icon: Heart, tone: 'bg-vie-tint text-vie-text' },
] as const;

const SOON = [
  { key: 'home', icon: Home, tone: 'bg-vie-tint text-vie-text' },
  { key: 'company', icon: Building2, tone: 'bg-economie-tint text-economie-text' },
  { key: 'influence', icon: TrendingUp, tone: 'bg-social-tint text-social-text' },
  { key: 'power', icon: Crown, tone: 'bg-politique-tint text-politique-text' },
] as const;

/** Page publique, affichée à l'adresse « / » aux visiteurs déconnectés. */
export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <div className="flex flex-wrap items-center gap-3">
          <ThemePicker />
          <Link
            to="/connexion"
            className="inline-flex min-h-11 items-center rounded-control border border-field-line bg-field px-5 font-semibold"
          >
            {t('signIn.submit')}
          </Link>
        </div>
      </header>

      <main className="grid gap-12">
        <section className="relative overflow-hidden rounded-card bg-brand px-5 pt-14 pb-32 text-center text-white shadow-card sm:px-10">
          <Skyline />
          <div className="relative mx-auto grid max-w-2xl justify-items-center gap-5">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-famille">
              <ShieldAlert aria-hidden size={16} />
              {t('landing.badge')}
            </p>
            <p className="text-sm font-semibold">{t('pitch.eyebrow')}</p>
            <h1 className="text-4xl text-white sm:text-6xl">{t('pitch.title')}</h1>
            <p className="max-w-xl text-lg">{t('landing.lead')}</p>
            <form
              className="mt-2 flex w-full max-w-lg flex-col gap-3 rounded-card bg-card p-3 text-ink shadow-card sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                const email = String(new FormData(event.currentTarget).get('email')).trim();
                // L'adresse passe par l'état de navigation, jamais par l'URL.
                void navigate('/inscription', { state: { email } });
              }}
            >
              <label className="sr-only" htmlFor="hero-email">
                {t('fields.email')}
              </label>
              <input
                id="hero-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={t('fields.email')}
                className="min-h-12 w-full min-w-0 rounded-control border border-field-line bg-field px-4"
              />
              <button
                type="submit"
                className="min-h-12 shrink-0 rounded-control bg-brand px-6 font-bold text-white"
              >
                {t('landing.start')}
              </button>
            </form>
            <p className="text-sm">{t('landing.free')}</p>
          </div>
        </section>

        {(
          [
            ['now', NOW],
            ['soon', SOON],
          ] as const
        ).map(([group, features]) => (
          <section key={group} className="grid gap-4">
            <h2 className="text-center text-2xl">{t(`landing.${group}`)}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ key, icon: Icon, tone }) => (
                <li key={key}>
                  <Card>
                    <div className="grid gap-3">
                      <span className={`grid size-12 place-items-center rounded-control ${tone}`}>
                        <Icon aria-hidden size={24} />
                      </span>
                      <h3 className="font-title text-lg font-bold text-heading">
                        {t(`landing.features.${key}.title`)}
                      </h3>
                      <p className="text-sm text-muted">{t(`landing.features.${key}.body`)}</p>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="rounded-card border-2 border-danger bg-danger-tint p-6 text-danger">
          <h2 className="flex items-center gap-2 text-xl text-danger">
            <ShieldAlert aria-hidden size={22} />
            {t('landing.warningTitle')}
          </h2>
          <p className="mt-2">{t('landing.warningBody')}</p>
        </section>
      </main>

      <footer className="pb-4 text-center text-sm text-muted">{t('landing.footer')}</footer>
    </div>
  );
}
