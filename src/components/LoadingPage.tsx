import { useTranslation } from 'react-i18next';

export function LoadingPage() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-dvh place-items-center">
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    </main>
  );
}
