import { useTranslation } from 'react-i18next';
import { Button, Card, ErrorMessage } from '../components/ui';
import { ProfileImage } from '../features/profile/richtext/ProfileImage';
import { useImageQueue, useModerateImage } from '../features/profile/richtext/queries';
import { useCommentModeration, useCommentQueue } from '../features/profile/queries';
import {
  moderationErrorKey,
  useModerationCommand,
  useModerationQueue,
  type Reason,
} from '../features/moderation/queries';

/** File de modération. La base refuse l'accès à qui n'est pas modérateur. */
export function ModerationPage() {
  const { t } = useTranslation();
  const queue = useModerationQueue();
  const command = useModerationCommand();
  const comments = useCommentQueue();
  const commentCommand = useCommentModeration();
  const images = useImageQueue();
  const imageCommand = useModerateImage();

  return (
    <div className="grid gap-5">
      <h1 className="page-banner">{t('moderation.queueTitle')}</h1>
      {command.error && <ErrorMessage>{t(moderationErrorKey(command.error.message))}</ErrorMessage>}
      {queue.isError && <ErrorMessage>{t('moderation.denied')}</ErrorMessage>}
      {queue.isPending && (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      )}
      {commentCommand.error && (
        <ErrorMessage>{t(moderationErrorKey(commentCommand.error.message))}</ErrorMessage>
      )}
      {queue.data?.length === 0 && <p className="text-muted">{t('moderation.empty')}</p>}
      {queue.data?.map((row) => (
        <Card key={row.character_id}>
          <div className="grid gap-3">
            <h2 className="text-xl break-words">{row.name}</h2>
            <p className="text-sm text-muted">
              {t('moderation.count', { count: row.reports })}
              {row.reasons.length > 0 &&
                ` · ${row.reasons.map((r) => t(`moderation.reasons.${r as Reason}`)).join(', ')}`}
              {row.hidden && ` · ${t('moderation.hidden')}`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                disabled={command.isPending}
                onClick={() =>
                  command.mutate({
                    type: 'decide',
                    character: row.character_id,
                    action: row.hidden ? 'restore' : 'hide',
                  })
                }
              >
                {t(row.hidden ? 'moderation.restore' : 'moderation.hide')}
              </Button>
              {row.reports > 0 && (
                <Button
                  variant="secondary"
                  disabled={command.isPending}
                  onClick={() =>
                    command.mutate({
                      type: 'decide',
                      character: row.character_id,
                      action: 'dismiss',
                    })
                  }
                >
                  {t('moderation.dismiss')}
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}
      <h2 className="text-2xl">{t('moderation.commentsTitle')}</h2>
      {comments.data?.length === 0 && <p className="text-muted">{t('moderation.emptyComments')}</p>}
      {comments.data?.map((row) => (
        <Card key={row.comment_id}>
          <div className="grid gap-3">
            <p className="font-semibold break-words">
              {row.author_name} → {row.profile_name}
            </p>
            <p className="break-words whitespace-pre-line">{row.body}</p>
            <p className="text-sm text-muted">
              {t('moderation.count', { count: row.reports })}
              {row.reasons.length > 0 &&
                ` · ${row.reasons.map((r) => t(`moderation.reasons.${r as Reason}`)).join(', ')}`}
              {row.hidden && ` · ${t('moderation.hidden')}`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                disabled={commentCommand.isPending}
                onClick={() =>
                  commentCommand.mutate({
                    comment: row.comment_id,
                    action: row.hidden ? 'restore' : 'hide',
                  })
                }
              >
                {t(row.hidden ? 'moderation.restore' : 'moderation.hide')}
              </Button>
              {row.reports > 0 && (
                <Button
                  variant="secondary"
                  disabled={commentCommand.isPending}
                  onClick={() =>
                    commentCommand.mutate({ comment: row.comment_id, action: 'dismiss' })
                  }
                >
                  {t('moderation.dismiss')}
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}
      <h2 className="text-2xl">{t('moderation.imagesTitle')}</h2>
      {imageCommand.error && (
        <ErrorMessage>{t(moderationErrorKey(imageCommand.error.message))}</ErrorMessage>
      )}
      {images.data?.length === 0 && <p className="text-muted">{t('moderation.emptyImages')}</p>}
      {images.data?.map((row) => (
        <Card key={row.image_id}>
          <div className="grid gap-3">
            <p className="font-semibold break-words">{row.owner_name}</p>
            <ProfileImage id={row.image_id} />
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                disabled={imageCommand.isPending}
                onClick={() => imageCommand.mutate({ image: row.image_id, action: 'approve' })}
              >
                {t('moderation.approveImage')}
              </Button>
              <Button
                variant="secondary"
                disabled={imageCommand.isPending}
                onClick={() => imageCommand.mutate({ image: row.image_id, action: 'reject' })}
              >
                {t('moderation.rejectImage')}
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
