import { Landmark, LogOut, Map, ShieldCheck, ShoppingBag, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, buttonStyles, Card } from '../components/ui';
import { useSession } from '../features/auth/session';
import { useSignOut } from '../features/auth/useSignOut';
import { useBlocks, useIsModerator, useModerationCommand } from '../features/moderation/queries';
import { ThemePicker } from '../features/theme/ThemePicker';

export function MenuPage() {
  const { t } = useTranslation();
  const session = useSession();
  const signOut = useSignOut();
  const isModerator = useIsModerator().data;
  const blocks = useBlocks();
  const moderation = useModerationCommand();
  return (
    <div className="grid max-w-xl gap-6">
      <h1 className="text-3xl">{t('menu.title')}</h1>
      <Link to="/boutique" className={buttonStyles.primary}>
        <ShoppingBag aria-hidden size={18} />
        {t('nav.shop')}
      </Link>
      <Link to="/plan" className={buttonStyles.primary}>
        <Map aria-hidden size={18} />
        {t('nav.map')}
      </Link>
      <Link to="/place" className={buttonStyles.secondary}>
        <Landmark aria-hidden size={18} />
        {t('nav.place')}
      </Link>
      <Link to="/profil" className={buttonStyles.secondary}>
        <UserRound aria-hidden size={18} />
        {t('profile.mine')}
      </Link>
      {isModerator && (
        <Link to="/moderation" className={buttonStyles.secondary}>
          <ShieldCheck aria-hidden size={18} />
          {t('moderation.queueTitle')}
        </Link>
      )}
      <Card>
        <h2 className="mb-3 text-xl">{t('moderation.blocked')}</h2>
        {blocks.data?.length ? (
          <ul className="grid gap-2">
            {blocks.data.map((block) => (
              <li
                key={block.character_id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span className="break-words">{block.name}</span>
                <button
                  type="button"
                  className="min-h-11 text-sm font-semibold text-link underline"
                  disabled={moderation.isPending}
                  onClick={() =>
                    moderation.mutate({ type: 'unblock', character: block.character_id })
                  }
                >
                  {t('moderation.unblock')}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t('moderation.noBlocks')}</p>
        )}
      </Card>
      <Card>
        <h2 className="mb-3 text-xl">{t('theme.label')}</h2>
        <ThemePicker />
      </Card>
      <Card>
        <h2 className="mb-3 text-xl">{t('menu.account')}</h2>
        <p className="mb-4 break-words text-muted">{session?.user.email}</p>
        <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
          <LogOut aria-hidden size={18} />
          {t('common.signOut')}
        </Button>
      </Card>
    </div>
  );
}
