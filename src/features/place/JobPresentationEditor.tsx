import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../../components/ui';
import { placeErrorKey, useJobPage, useSaveJobPresentation } from './queries';

export const PRESENTATION_MAX = 500;

/** « Mon boulot » : le texte qui présente mon métier sur ma page métier. */
export function JobPresentationEditor({ characterId }: { characterId: string }) {
  const page = useJobPage(characterId);
  if (!page.data) return null;
  return <Editor characterId={characterId} saved={page.data.presentation} />;
}

function Editor({ characterId, saved }: { characterId: string; saved: string }) {
  const { t } = useTranslation();
  const save = useSaveJobPresentation(characterId);
  const [text, setText] = useState(saved);
  const dirty = text.trim() !== saved;

  return (
    <Card>
      <div className="grid gap-3">
        <h2 className="text-xl">{t('place.myPresentation')}</h2>
        <p className="text-sm text-muted">{t('place.presentationIntro')}</p>
        <label htmlFor="job-presentation" className="text-sm font-semibold">
          {t('place.presentation')}
        </label>
        <textarea
          id="job-presentation"
          rows={5}
          value={text}
          maxLength={PRESENTATION_MAX}
          aria-describedby="job-presentation-hint"
          onChange={(event) => setText(event.target.value)}
          className="w-full rounded-control border border-field-line bg-field px-4 py-3 text-base text-ink"
        />
        <p id="job-presentation-hint" className="text-sm text-muted">
          {t('place.presentationHint', { count: text.length, max: PRESENTATION_MAX })}
        </p>
        {save.error && <ErrorMessage>{t(placeErrorKey(save.error.message))}</ErrorMessage>}
        {save.isSuccess && !dirty && (
          <p role="status" className="text-sm font-semibold">
            {t('place.saved')}
          </p>
        )}
        <Button disabled={save.isPending || !dirty} onClick={() => save.mutate(text)}>
          {t('place.save')}
        </Button>
      </div>
    </Card>
  );
}
