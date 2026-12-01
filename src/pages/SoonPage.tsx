import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui';

/** Écran annoncé dans le menu, pas encore construit. */
export function SoonPage({ page }: { page: 'messages' | 'family' }) {
  const { t } = useTranslation();
  return (
    <div className="grid max-w-2xl gap-5">
      <h1 className="page-banner">{t(`soon.${page}.title`)}</h1>
      <Card>
        <div className="grid gap-3">
          <p className="w-fit rounded-full bg-social-tint px-3 py-1 text-sm font-semibold text-social-text">
            {t('soon.badge')}
          </p>
          <p>{t(`soon.${page}.body`)}</p>
        </div>
      </Card>
    </div>
  );
}
