import { Flag } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../../components/ui';
import { PlayerActions } from '../moderation/PlayerActions';
import { CommentForm } from './CommentForm';
import { profileErrorKey, useProfileCommand, useProfileComments } from './queries';

const LINK = 'inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted underline';

type Props = {
  profileId: string;
  /** Mon personnage. */
  myCharacterId: string;
  isMine: boolean;
  open: boolean;
};

export function Comments({ profileId, myCharacterId, isMine, open }: Props) {
  const { t } = useTranslation();
  const comments = useProfileComments(profileId);
  const command = useProfileCommand(myCharacterId);
  const [reporting, setReporting] = useState<number | null>(null);
  const [reported, setReported] = useState<number | null>(null);

  return (
    <Card>
      <div className="grid gap-4">
        <h2 className="text-xl">{t('profile.comments')}</h2>
        {command.error && <ErrorMessage>{t(profileErrorKey(command.error.message))}</ErrorMessage>}
        {comments.isPending && (
          <p role="status" className="text-muted">
            {t('common.loading')}
          </p>
        )}
        {comments.data?.length === 0 && <p className="text-muted">{t('profile.noComments')}</p>}
        <ul className="grid gap-4">
          {comments.data?.map((comment) => (
            <li key={comment.id} className="grid gap-2 border-b border-field-line pb-4">
              <p className="font-semibold break-words">
                {comment.author_name}
                {comment.status === 'pending' && (
                  <span className="ml-2 text-sm font-normal text-muted">
                    {t(isMine ? 'profile.pendingOwner' : 'profile.pendingMine')}
                  </span>
                )}
              </p>
              <p className="break-words whitespace-pre-line">{comment.body}</p>
              <div className="flex flex-wrap gap-x-4">
                {isMine && comment.status === 'pending' && (
                  <>
                    <Button
                      disabled={command.isPending}
                      onClick={() =>
                        command.mutate({ type: 'decide', comment: comment.id, action: 'approve' })
                      }
                    >
                      {t('profile.approve')}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={command.isPending}
                      onClick={() =>
                        command.mutate({ type: 'decide', comment: comment.id, action: 'reject' })
                      }
                    >
                      {t('profile.reject')}
                    </Button>
                  </>
                )}
                {isMine && comment.status === 'approved' && (
                  <button
                    type="button"
                    className={LINK}
                    disabled={command.isPending}
                    onClick={() =>
                      command.mutate({ type: 'decide', comment: comment.id, action: 'delete' })
                    }
                  >
                    {t('profile.delete')}
                  </button>
                )}
                {comment.mine && (
                  <button
                    type="button"
                    className={LINK}
                    disabled={command.isPending}
                    onClick={() => command.mutate({ type: 'delete_comment', comment: comment.id })}
                  >
                    {t('profile.deleteMine')}
                  </button>
                )}
                {!comment.mine && comment.status === 'approved' && (
                  <button
                    type="button"
                    className={LINK}
                    aria-expanded={reporting === comment.id}
                    onClick={() => setReporting(reporting === comment.id ? null : comment.id)}
                  >
                    <Flag aria-hidden size={16} />
                    {t('moderation.report')}
                  </button>
                )}
              </div>
              {reporting === comment.id && reported !== comment.id && (
                <div role="group" aria-label={t('profile.reportWhy')} className="grid gap-2">
                  {(['behaviour', 'underage', 'other'] as const).map((reason) => (
                    <Button
                      key={reason}
                      variant="secondary"
                      disabled={command.isPending}
                      onClick={() =>
                        command.mutate(
                          { type: 'report_comment', comment: comment.id, reason },
                          { onSuccess: () => setReported(comment.id) },
                        )
                      }
                    >
                      {t(`moderation.reasons.${reason}`)}
                    </Button>
                  ))}
                </div>
              )}
              {reported === comment.id && (
                <p role="status" className="text-sm font-semibold">
                  {t('moderation.reported')}
                </p>
              )}
              {isMine && !comment.mine && (
                <PlayerActions characterId={comment.author_id} name={comment.author_name} />
              )}
            </li>
          ))}
        </ul>
        {!isMine &&
          (open ? (
            <CommentForm authorId={myCharacterId} profileId={profileId} />
          ) : (
            <p className="text-muted">{t('profile.closed')}</p>
          ))}
      </div>
    </Card>
  );
}
