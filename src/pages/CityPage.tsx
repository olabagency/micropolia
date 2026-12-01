import { useTranslation } from 'react-i18next';
import { CityExplorer } from '../features/city/CityExplorer';

/** Plan des rues en plein écran : on le déplace et on le zoome pour choisir un lieu. */
export function CityPage() {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4">
      <header>
        <h1 className="page-banner">{t('city.pageTitle')}</h1>
        <p className="mt-1 text-muted">{t('city.hint')}</p>
      </header>
      <CityExplorer className="h-[68dvh] min-h-[420px]" />
    </div>
  );
}
