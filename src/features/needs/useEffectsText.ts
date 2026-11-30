import { useTranslation } from 'react-i18next';
import type { NeedKey } from './state';

/** « +35 énergie, −10 moral » */
export function useEffectsText() {
  const { t } = useTranslation();
  return (effects: Partial<Record<NeedKey, number>>) =>
    Object.entries(effects)
      .map(([need, delta]) =>
        t(delta > 0 ? 'needs.gain' : 'needs.cost', {
          value: Math.abs(delta),
          need: t(`needs.names.${need as NeedKey}`).toLocaleLowerCase('fr'),
        }),
      )
      .join(', ');
}
