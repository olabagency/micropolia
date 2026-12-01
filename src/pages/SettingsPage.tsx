import { ArrowLeft, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Logo } from '../components/Logo';
import { Button, buttonStyles, Card } from '../components/ui';
import { useSession } from '../features/auth/session';
import { useSignOut } from '../features/auth/useSignOut';
import { useBlocks, useIsModerator, useModerationCommand } from '../features/moderation/queries';
import { ThemePicker } from '../features/theme/ThemePicker';

/** Paramètres : une page unique, sans menu latéral, ouverte depuis le haut à droite. */
export function SettingsPage() {
  const { t } = useTranslation();
  const session = useSession();
  const signOut = useSignOut();
  const isModerator = useIsModerator().data;
  const blocks = useBlocks();
  const moderation = useModerationCommand();
  return (
    <div className="mx-auto grid max-w-xl gap-6 p-4 pb-12 lg:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 font-semibold shadow-card"
        >
          <ArrowLeft aria-hidden size={18} />
          {t('menu.back')}
        </Link>
      </header>
      <h1 className="page-banner">{t('menu.title')}</h1>
      <Link to="/profil" className={buttonStyles.primary}>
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
