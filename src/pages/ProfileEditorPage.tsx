import { Eye } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, buttonStyles, Card, ErrorMessage } from '../components/ui';
import { useMyCharacters } from '../features/character/queries';
import { useMyInteractionsOpen, useSetInteractionsOpen } from '../features/interactions/queries';
import { BANNERS, BIO_MAX, MOODS } from '../features/profile/options';
import { ProfileCard } from '../features/profile/ProfileCard';
import { profileErrorKey, useMyProfile, useProfileCommand } from '../features/profile/queries';

/** Éditeur : brouillon privé, aperçu, puis publication. */
export function ProfileEditorPage() {
  const { t } = useTranslation();
  const character = useMyCharacters().data?.[0];
  const profile = useMyProfile(character?.id);
  if (!character) return null;
  if (!profile.data) {
    return profile.isError ? (
      <ErrorMessage>{t('profile.loadError')}</ErrorMessage>
    ) : (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }
  return <Editor character={character} profile={profile.data} />;
}

type EditorProps = {
  character: NonNullable<ReturnType<typeof useMyCharacters>['data']>[number];
  profile: NonNullable<ReturnType<typeof useMyProfile>['data']>;
};

function Editor({ character, profile }: EditorProps) {
  const { t } = useTranslation();
  const command = useProfileCommand(character.id);
  const gestures = useMyInteractionsOpen(character.id);
  const setGestures = useSetInteractionsOpen(character.id);
  const [banner, setBanner] = useState(profile.draft_banner);
  const [mood, setMood] = useState<string | null>(profile.draft_mood);
  const [bio, setBio] = useState(profile.draft_bio);
  const [preview, setPreview] = useState(false);
  const [done, setDone] = useState<'saved' | 'published' | null>(null);
  const name = `${character.first_name} ${character.last_name}`;
  const dirty =
    banner !== profile.draft_banner || mood !== profile.draft_mood || bio !== profile.draft_bio;
  const upToDate =
    !dirty &&
    profile.published_at !== null &&
    banner === profile.banner &&
    mood === profile.mood &&
    bio === profile.bio;

  const save = (after?: () => void) =>
    command.mutate(
      { type: 'save', banner, mood, bio },
      {
        onSuccess: () => {
          setDone('saved');
          after?.();
        },
      },
    );
  const publish = () =>
    save(() => command.mutate({ type: 'publish' }, { onSuccess: () => setDone('published') }));

  return (
    <div className="grid max-w-3xl gap-5">
      <h1 className="page-banner">{t('profile.editorTitle')}</h1>
      <p className="text-muted">{t('profile.editorIntro')}</p>
      <Card>
        <div className="grid gap-5">
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">{t('profile.banner')}</legend>
            <div className="flex flex-wrap gap-2">
              {BANNERS.map((key) => (
                <label key={key} className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="banner"
                    checked={banner === key}
                    onChange={() => setBanner(key)}
                  />
                  {t(`profile.banners.${key}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">{t('profile.mood')}</legend>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="mood"
                  checked={mood === null}
                  onChange={() => setMood(null)}
                />
                {t('profile.noMood')}
              </label>
              {MOODS.map((key) => (
                <label key={key} className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="mood"
                    checked={mood === key}
                    onChange={() => setMood(key)}
                  />
                  {t(`profile.moods.${key}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-1.5">
            <label htmlFor="bio" className="text-sm font-semibold">
              {t('profile.bio')}
            </label>
            <textarea
              id="bio"
              rows={6}
              value={bio}
              maxLength={BIO_MAX}
              aria-describedby="bio-hint"
              onChange={(event) => setBio(event.target.value)}
              className="w-full rounded-control border border-field-line bg-field px-4 py-3 text-base text-ink"
            />
            <p id="bio-hint" className="text-sm text-muted">
              {t('profile.bioHint', { count: bio.length, max: BIO_MAX })}
            </p>
          </div>
          {command.error && (
            <ErrorMessage>{t(profileErrorKey(command.error.message))}</ErrorMessage>
          )}
          {done && !dirty && (
            <p role="status" className="text-sm font-semibold">
              {t(done === 'published' ? 'profile.published' : 'profile.saved')}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            <Button variant="secondary" onClick={() => setPreview(!preview)} aria-pressed={preview}>
              <Eye aria-hidden size={18} />
              {t('profile.preview')}
            </Button>
            <Button
              variant="secondary"
              disabled={command.isPending || !dirty}
              onClick={() => save()}
            >
              {t('profile.saveDraft')}
            </Button>
            <Button disabled={command.isPending || upToDate} onClick={publish}>
              {t('profile.publish')}
            </Button>
          </div>
        </div>
      </Card>
      {preview && (
        <section aria-label={t('profile.preview')} className="grid gap-2">
          <p className="text-sm font-semibold text-muted">{t('profile.previewNote')}</p>
          <ProfileCard
            avatar={character.avatar}
            name={name}
            age={character.age}
            jobKey={null}
            banner={banner}
            mood={mood}
            bio={bio}
          />
        </section>
      )}
      <Card>
        <div className="grid gap-3">
          <h2 className="text-xl">{t('profile.commentsSetting')}</h2>
          <label className="inline-flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={profile.comments_open}
              disabled={command.isPending}
              onChange={(event) =>
                command.mutate({ type: 'comments_open', open: event.target.checked })
              }
            />
            {t('profile.commentsOpen')}
          </label>
          <label className="inline-flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={gestures.data ?? true}
              disabled={setGestures.isPending || gestures.data === undefined}
              onChange={(event) => setGestures.mutate(event.target.checked)}
            />
            {t('interactions.setting')}
          </label>
          {profile.pending_comments > 0 && (
            <p className="font-semibold">
              {t('profile.pendingCount', { count: profile.pending_comments })}
            </p>
          )}
          <Link to={`/profil/${character.id}`} className={buttonStyles.secondary}>
            {t('profile.viewPublic')}
          </Link>
        </div>
      </Card>
    </div>
  );
}
