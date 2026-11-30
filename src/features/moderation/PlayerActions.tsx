import { Ban, Flag } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ErrorMessage } from '../../components/ui';
import { moderationErrorKey, REASONS, useModerationCommand } from './queries';

const LINK = 'inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted underline';

/** Signaler ou bloquer un autre joueur. */
export function PlayerActions({ characterId, name }: { characterId: string; name: string }) {
  const { t } = useTranslation();
  const command = useModerationCommand();
  const [reporting, setReporting] = useState(false);
  const reported = command.isSuccess && command.variables.type === 'report';

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-x-4">
        <button
          type="button"
          className={LINK}
          aria-expanded={reporting}
          aria-label={`${t('moderation.report')} : ${name}`}
          onClick={() => setReporting(!reporting)}
        >
          <Flag aria-hidden size={16} />
          {t('moderation.report')}
        </button>
        <button
          type="button"
          className={LINK}
          disabled={command.isPending}
          aria-label={`${t('moderation.block')} : ${name}`}
          onClick={() =>
            window.confirm(t('moderation.confirmBlock', { name })) &&
            command.mutate({ type: 'block', character: characterId })
          }
        >
          <Ban aria-hidden size={16} />
          {t('moderation.block')}
        </button>
      </div>
      {reporting && !reported && (
        <div role="group" aria-label={t('moderation.why')} className="grid gap-2">
          <p className="text-sm font-semibold">{t('moderation.why')}</p>
          {REASONS.map((reason) => (
            <Button
              key={reason}
              variant="secondary"
              disabled={command.isPending}
              onClick={() => command.mutate({ type: 'report', character: characterId, reason })}
            >
              {t(`moderation.reasons.${reason}`)}
            </Button>
          ))}
        </div>
      )}
      {reported && (
        <p role="status" className="text-sm font-semibold">
          {t('moderation.reported')}
        </p>
      )}
      {command.error && <ErrorMessage>{t(moderationErrorKey(command.error.message))}</ErrorMessage>}
    </div>
  );
}
