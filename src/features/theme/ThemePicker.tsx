import { Monitor, Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { getTheme, setTheme, subscribeTheme, THEMES } from './theme';

const ICONS = { system: Monitor, light: Sun, dark: Moon };

export function ThemePicker() {
  const { t } = useTranslation();
  const current = useSyncExternalStore(subscribeTheme, getTheme);
  return (
    <div
      role="group"
      aria-label={t('theme.label')}
      className="inline-flex rounded-full bg-card p-1 shadow-card"
    >
      {THEMES.map((theme) => {
        const Icon = ICONS[theme];
        return (
          <button
            key={theme}
            type="button"
            aria-pressed={current === theme}
            aria-label={t(`theme.${theme}`)}
            title={t(`theme.${theme}`)}
            onClick={() => setTheme(theme)}
            className="grid size-11 place-items-center rounded-full text-muted aria-pressed:bg-memoire-tint aria-pressed:text-memoire-text"
          >
            <Icon aria-hidden size={18} />
          </button>
        );
      })}
    </div>
  );
}
