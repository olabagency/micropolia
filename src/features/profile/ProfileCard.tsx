import { useTranslation } from 'react-i18next';
import { AvatarImage } from '../character/AvatarImage';
import { parseAvatar } from '../character/avatar';
import { BANNER_COLORS, isBanner, isMood } from './options';
import { RichTextView } from './richtext/RichTextView';
import { isDocEmpty, type RichDoc } from './richtext/schema';

type Props = {
  avatar: unknown;
  name: string;
  age: number;
  jobKey: string | null;
  banner: string | null;
  mood: string | null;
  bio: string | null;
  /** Texte enrichi ; s'il manque, on montre la présentation simple. */
  doc?: RichDoc | null;
};

/** Profil tel que le voient les autres. Le texte est affiché comme texte, jamais comme HTML. */
export function ProfileCard({ avatar, name, age, jobKey, banner, mood, bio, doc }: Props) {
  const { t } = useTranslation();
  const [from, to] = BANNER_COLORS[isBanner(banner) ? banner : 'dawn'];
  const paragraphs = (bio ?? '').split(/\n{2,}/).filter((part) => part.trim() !== '');
  return (
    <article className="overflow-hidden rounded-card bg-card shadow-card">
      <div
        aria-hidden
        className="h-28 sm:h-36"
        style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      />
      <div className="-mt-12 grid gap-4 p-6 pt-0 sm:p-8 sm:pt-0">
        <AvatarImage
          avatar={parseAvatar(avatar)}
          view="face"
          label={name}
          className="size-24 rounded-full border-4 border-card"
        />
        <div>
          <h1 className="text-3xl break-words">{name}</h1>
          <p className="text-muted">
            {t('profile.age', { count: age })}
            {jobKey && ` · ${t(`work.jobs.${jobKey}.name` as 'work.jobs.clerk.name')}`}
            {isMood(mood) && ` · ${t(`profile.moods.${mood}`)}`}
          </p>
        </div>
        {doc && !isDocEmpty(doc) ? (
          <RichTextView doc={doc} />
        ) : paragraphs.length > 0 ? (
          <div className="grid gap-3">
            {paragraphs.map((part, index) => (
              <p key={index} className="break-words whitespace-pre-line">
                {part}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-muted">{t('profile.noBio')}</p>
        )}
      </div>
    </article>
  );
}
