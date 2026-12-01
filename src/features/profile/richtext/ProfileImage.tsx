import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useProfileImage } from './queries';

/** Image de profil. Tant qu'elle n'est pas approuvée, les autres voient un cadre d'attente. */
export function ProfileImage({ id, className = '' }: { id: string; className?: string }) {
  const { t } = useTranslation();
  const image = useProfileImage(id);
  if (image.data) {
    return (
      <img
        src={`data:image/webp;base64,${image.data}`}
        alt={t('profile.rich.imageAlt')}
        className={`mx-auto block h-auto max-w-full rounded-control ${className}`}
        draggable={false}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={t('profile.rich.imagePending')}
      className="mx-auto grid max-w-sm place-items-center gap-1 rounded-control border-2 border-dashed border-field-line bg-page p-6 text-center text-sm text-muted"
    >
      <ImageOff aria-hidden size={24} />
      {image.isPending ? t('common.loading') : t('profile.rich.imagePending')}
    </div>
  );
}
