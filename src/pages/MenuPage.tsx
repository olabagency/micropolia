import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '../components/ui';
import { useSession } from '../features/auth/session';
import { useSignOut } from '../features/auth/useSignOut';
import { ThemePicker } from '../features/theme/ThemePicker';

export function MenuPage() {
  const { t } = useTranslation();
  const session = useSession();
  const signOut = useSignOut();
  return (
    <div className="grid max-w-xl gap-6">
      <h1 className="text-3xl">{t('menu.title')}</h1>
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
