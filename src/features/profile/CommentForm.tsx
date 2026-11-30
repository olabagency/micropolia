import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ErrorMessage } from '../../components/ui';
import { COMMENT_MAX } from './options';
import { profileErrorKey, useProfileCommand } from './queries';

/** Un commentaire reste en attente jusqu'à l'accord du propriétaire du profil. */
export function CommentForm({ authorId, profileId }: { authorId: string; profileId: string }) {
  const { t } = useTranslation();
  const command = useProfileCommand(authorId);
  const [body, setBody] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    command.mutate({ type: 'comment', profile: profileId, body }, { onSuccess: () => setBody('') });
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor="comment-body" className="text-sm font-semibold">
        {t('profile.comment.label')}
      </label>
      <textarea
        id="comment-body"
        value={body}
        maxLength={COMMENT_MAX}
        rows={3}
        onChange={(event) => setBody(event.target.value)}
        aria-describedby="comment-hint"
        className="w-full rounded-control border border-field-line bg-field px-4 py-3 text-base text-ink"
      />
      <p id="comment-hint" className="text-sm text-muted">
        {t('profile.comment.hint', { count: body.length, max: COMMENT_MAX })}
      </p>
      {command.error && <ErrorMessage>{t(profileErrorKey(command.error.message))}</ErrorMessage>}
      {command.isSuccess && (
        <p role="status" className="text-sm font-semibold">
          {t('profile.comment.sent')}
        </p>
      )}
      <Button type="submit" disabled={command.isPending || body.trim() === ''}>
        {t('profile.comment.send')}
      </Button>
    </form>
  );
}
