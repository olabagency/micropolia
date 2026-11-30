import { House, LogOut, Menu, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { useSignOut } from '../features/auth/useSignOut';
import { ThemePicker } from '../features/theme/ThemePicker';
import { Logo } from './Logo';
import { Button } from './ui';

type NavItem = { to: string; label: 'nav.home' | 'nav.menu'; icon: LucideIcon };

// Une entrée s'ajoute seulement quand son écran existe (voir DESIGN.md).
const SIDEBAR: NavItem[] = [{ to: '/', label: 'nav.home', icon: House }];
const BOTTOM_BAR: NavItem[] = [...SIDEBAR, { to: '/menu', label: 'nav.menu', icon: Menu }];

export function AppShell() {
  const { t } = useTranslation();
  const signOut = useSignOut();

  return (
    <div className="mx-auto flex max-w-[1440px] gap-5 p-4 pb-28 lg:p-5">
      <aside className="sticky top-5 hidden h-[calc(100dvh-2.5rem)] w-[248px] shrink-0 flex-col rounded-card bg-card p-4 shadow-card lg:flex">
        <div className="mb-6 px-1 pt-1">
          <Logo />
        </div>
        <nav aria-label={t('nav.label')} className="grid gap-1">
          {SIDEBAR.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className="flex min-h-11 items-center gap-3 rounded-control px-2 font-semibold aria-[current=page]:bg-brand aria-[current=page]:text-white aria-[current=page]:shadow-card"
            >
              <span className="grid size-8 place-items-center rounded-[10px] bg-white/15">
                <Icon aria-hidden size={18} />
              </span>
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid justify-items-center gap-4">
          <ThemePicker />
          <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            <LogOut aria-hidden size={18} />
            {t('common.signOut')}
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="mb-6 lg:hidden">
          <Logo />
        </header>
        <main>
          <Outlet />
        </main>
      </div>

      <nav
        aria-label={t('nav.label')}
        className="fixed inset-x-0 bottom-0 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {BOTTOM_BAR.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted aria-[current=page]:text-link"
          >
            <Icon aria-hidden size={22} />
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
