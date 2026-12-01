import { Eye, Save, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, buttonStyles, Card, ErrorMessage } from '../../components/ui';
import type { useMyCharacters } from '../character/queries';
import { useMyInteractionsOpen, useSetInteractionsOpen } from '../interactions/queries';
import { BANNERS, MOODS } from './options';
import { ProfileCard } from './ProfileCard';
import { profileErrorKey, useMyProfile, useProfileCommand } from './queries';
import { RichEditor } from './richtext/RichEditor';
import { useMyDoc, useMyImages, useSaveProfile, useUploadImage } from './richtext/queries';
import { docFromText, emptyDoc, isDocEmpty, type RichDoc } from './richtext/schema';

type Character = NonNullable<ReturnType<typeof useMyCharacters>['data']>[number];

/** Onglet « Mon profil » : texte enrichi en brouillon, aperçu, puis publication. */
export function ProfileEditor({ character }: { character: Character }) {
  const { t } = useTranslation();
  const profile = useMyProfile(character.id);
  const mine = useMyDoc(character.id);
  if (!profile.data || !mine.data) {
    return profile.isError || mine.isError ? (
      <ErrorMessage>{t('profile.loadError')}</ErrorMessage>
    ) : (
      <p role="status" className="text-muted">
        {t('common.loading')}
      </p>
    );
  }
  const initial =
    mine.data.draft ??
    mine.data.published ??
    (mine.data.draftBio || mine.data.bio
      ? docFromText(mine.data.draftBio || mine.data.bio)
      : emptyDoc());
  return (
    <Editor
      character={character}
      profile={profile.data}
      initialDoc={initial}
      published={mine.data.published}
    />
  );
}

type EditorProps = {
  character: Character;
  profile: NonNullable<ReturnType<typeof useMyProfile>['data']>;
  initialDoc: RichDoc;
  published: RichDoc | null;
};

function Editor({ character, profile, initialDoc, published }: EditorProps) {
  const { t } = useTranslation();
  const command = useProfileCommand(character.id);
  const save = useSaveProfile(character.id);
  const upload = useUploadImage(character.id);
  const images = useMyImages(character.id);
  const gestures = useMyInteractionsOpen(character.id);
  const setGestures = useSetInteractionsOpen(character.id);
  const [banner, setBanner] = useState(profile.draft_banner);
  const [mood, setMood] = useState<string | null>(profile.draft_mood);
  const [doc, setDoc] = useState<RichDoc>(initialDoc);
  const [edited, setEdited] = useState(false);
  const [preview, setPreview] = useState(false);
  const [done, setDone] = useState<'saved' | 'published' | null>(null);
  const name = `${character.first_name} ${character.last_name}`;
  const dirty = edited || banner !== profile.draft_banner || mood !== profile.draft_mood;
  const failure = save.error ?? command.error;

  // Un texte non enregistré ne doit pas disparaître sans prévenir.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const saveNow = (after?: () => void) =>
    save.mutate(
      { banner, mood, doc },
      {
        onSuccess: () => {
          setEdited(false);
          setDone('saved');
          after?.();
        },
      },
    );
  const publish = () =>
    saveNow(() => command.mutate({ type: 'publish' }, { onSuccess: () => setDone('published') }));

  // Ctrl+S / Cmd+S enregistre le brouillon. Le gestionnaire est relu à chaque rendu.
  const saveRef = useRef(saveNow);
  useEffect(() => {
    saveRef.current = saveNow;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const busy = save.isPending || command.isPending;
  const upToDate = !dirty && profile.published_at !== null && published !== null;

  return (
    <div className="grid gap-5">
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
            <span className="text-sm font-semibold">{t('profile.bio')}</span>
            <RichEditor
              initial={initialDoc}
              imageStatus={images.data ?? {}}
              uploadImage={(data) => upload.mutateAsync(data)}
              onChange={(next) => {
                setDoc(next);
                setEdited(true);
                setDone(null);
              }}
            />
          </div>
          {failure && <ErrorMessage>{t(profileErrorKey(failure.message))}</ErrorMessage>}
          {done && !dirty && (
            <p role="status" className="text-sm font-semibold">
              {t(done === 'published' ? 'profile.published' : 'profile.saved')}
            </p>
          )}
          {dirty && <p className="text-sm text-muted">{t('profile.rich.unsaved')}</p>}
          <div className="grid gap-2 sm:grid-cols-3">
            <Button variant="secondary" onClick={() => setPreview(!preview)} aria-pressed={preview}>
              <Eye aria-hidden size={18} />
              {t('profile.preview')}
            </Button>
            <Button variant="secondary" disabled={busy || !dirty} onClick={() => saveNow()}>
              <Save aria-hidden size={18} />
              {t('profile.saveDraft')}
            </Button>
            <Button disabled={busy || upToDate} onClick={publish}>
              <Send aria-hidden size={18} />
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
            bio={null}
            doc={isDocEmpty(doc) ? null : doc}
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
