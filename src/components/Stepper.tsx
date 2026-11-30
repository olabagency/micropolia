import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const STEPS = ['age', 'account', 'character'] as const;

/** Parcours d'arrivée dans la cité. `current` est l'index de l'étape en cours. */
export function Stepper({ current }: { current: 0 | 1 | 2 }) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('steps.label')} className="flex items-center gap-2">
      {STEPS.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? 'step' : undefined}
          className="grid min-w-0 flex-1 gap-1.5"
        >
          <span
            aria-hidden
            className={`h-1.5 rounded-full ${index <= current ? 'bg-brand' : 'bg-line'}`}
          />
          <span
            className={`flex items-center gap-1 text-xs font-semibold ${index === current ? 'text-link' : 'text-muted'}`}
          >
            {index < current && <Check aria-hidden size={14} />}
            {index + 1}. {t(`steps.${step}`)}
            {index < current && <span className="sr-only">({t('steps.done')})</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
