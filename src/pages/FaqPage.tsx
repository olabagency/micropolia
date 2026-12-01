import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Collapse } from '../components/motion/Collapse';
import { Card } from '../components/ui';

/** Questions, dans l'ordre d'affichage. Les textes sont dans `faq.items.<clé>` (fr.ts). */
export const FAQ_KEYS = [
  'what',
  'adults',
  'money',
  'services',
  'needs',
  'rent',
  'time',
  'ranks',
  'medals',
  'privacy',
  'gestures',
  'report',
  'chat',
  'next',
  'account',
] as const;
export type FaqKey = (typeof FAQ_KEYS)[number];

/** Foire aux questions : une question à la fois, qui se déplie. */
export function FaqPage() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<FaqKey | null>(null);

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="page-banner">{t('faq.title')}</h1>
        <p className="mt-2 text-muted">{t('faq.intro')}</p>
      </header>
      <ul className="grid gap-3">
        {FAQ_KEYS.map((key) => {
          const expanded = open === key;
          return (
            <li key={key}>
              <Card>
                <h2 className="text-lg">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`faq-${key}`}
                    onClick={() => setOpen(expanded ? null : key)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-bold"
                  >
                    {t(`faq.items.${key}.q`)}
                    <ChevronDown
                      aria-hidden
                      size={20}
                      className={`shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                </h2>
                <div id={`faq-${key}`}>
                  <Collapse open={expanded}>
                    <p className="pt-3 whitespace-pre-line text-muted">{t(`faq.items.${key}.a`)}</p>
                  </Collapse>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
