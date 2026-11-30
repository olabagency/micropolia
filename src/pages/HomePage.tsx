import { useTranslation } from 'react-i18next';

export function HomePage() {
  const { t } = useTranslation();
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="text-3xl">{t('home.title')}</h1>
        <p className="mt-1 text-muted">{t('home.subtitle')}</p>
      </header>
      <section className="rounded-card bg-brand p-6 text-white shadow-card sm:p-8">
        <h2 className="text-2xl text-white">{t('home.cardTitle')}</h2>
        <p className="mt-2 max-w-prose">{t('home.cardBody')}</p>
      </section>
    </div>
  );
}
