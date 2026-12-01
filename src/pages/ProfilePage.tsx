import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Card } from '../components/ui';
import { buttonStyles } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import { InteractionBar } from '../features/interactions/InteractionBar';
import { PlayerActions } from '../features/moderation/PlayerActions';
import { Comments } from '../features/profile/Comments';
import { ProfileCard } from '../features/profile/ProfileCard';
import { usePublicProfile } from '../features/profile/queries';
import { usePublicDoc } from '../features/profile/richtext/queries';

/** Profil public d'un citoyen, avec ses commentaires. */
export function ProfilePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const profile = usePublicProfile(id);
  const doc = usePublicDoc(id);
  const myId = useMyCharacters().data?.[0]?.id;

  if (profile.isPending || !myId) {
    return (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }
  const data = profile.data;
  if (!data) {
    return (
      <Card>
        <p>{t('profile.notFound')}</p>
      </Card>
    );
  }
  const name = `${data.first_name} ${data.last_name}`;

  return (
    <div className="grid gap-5">
      <ProfileCard
        avatar={data.avatar}
        name={name}
        age={data.age}
        jobKey={data.job_key}
        banner={data.banner}
        mood={data.mood}
        bio={data.bio}
        doc={doc.data}
      />
      {data.is_mine ? (
        <Link to="/profil" className={buttonStyles.secondary}>
          <Pencil aria-hidden size={18} />
          {t('profile.edit')}
        </Link>
      ) : (
        <Card>
          <div className="grid gap-4">
            <InteractionBar myCharacterId={myId} otherId={data.character_id} />
            <PlayerActions characterId={data.character_id} name={name} />
          </div>
        </Card>
      )}
      {!data.published && !data.is_mine ? (
        <Card>
          <p className="text-muted">{t('profile.unpublished')}</p>
        </Card>
      ) : (
        <Comments
          profileId={data.character_id}
          myCharacterId={myId}
          isMine={data.is_mine}
          open={data.comments_open}
        />
      )}
    </div>
  );
}
