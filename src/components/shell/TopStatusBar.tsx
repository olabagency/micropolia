import { LogOut, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useSignOut } from '../../features/auth/useSignOut';
import { useMyCharacters } from '../../features/character/queries';
import { useCityCounts } from '../../features/place/queries';
import { formatCityDate } from '../../lib/cityDate';
import { useNow } from '../../lib/useNow';
import { Illustration } from '../art/Illustration';
import { MobileMenu } from './MobileMenu';

/** Barre du haut : le joueur, ses réglages, et l'état de la cité (inscrits, actifs, connectés, heure). */
export function TopStatusBar({ pending }: { pending: number }) {
  const { t } = useTranslation();
  const signOut = useSignOut();
  const { pathname } = useLocation();
  const character = useMyCharacters().data?.[0];
  const counts = useCityCounts().data;
  const now = useNow();

  const stat = (value: number, key: 'registered' | 'active' | 'online') => (
    <span className="whitespace-nowrap">
      <b className="text-[#ffd23f]">{value.toLocaleString('fr-FR')}</b>{' '}
      {t(`topbar.${key}`, { count: value })}
    </span>
  );

  return (
    <header className="relative rounded-card bg-[#1d1650] px-3 py-2 text-white shadow-[0_4px_0_0_rgb(24_18_80/55%)] sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/" aria-label={t('topbar.home')} className="flex shrink-0 items-center gap-2">
            <Illustration name="logo" className="size-9" />
            <span className="font-title hidden text-lg font-extrabold text-[#ffd23f] sm:inline">
              Micropolia
            </span>
          </Link>
          {character && (
            <span className="font-title min-w-0 truncate font-bold">
              {character.first_name} {character.last_name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <p className="flex flex-wrap items-center justify-end gap-x-2 text-xs sm:text-sm">
            {counts && (
              <>
                {stat(counts.registered, 'registered')}
                <span aria-hidden>·</span>
                {stat(counts.active, 'active')}
                <span aria-hidden>·</span>
                {stat(counts.online, 'online')}
                <span aria-hidden className="hidden sm:inline">
                  ·
                </span>
              </>
            )}
            <span className="font-title font-bold whitespace-nowrap">
              {formatCityDate(new Date(now))}
            </span>
          </p>
          <div className="flex items-center">
            <Link
              to="/parametres"
              title={t('nav.settings')}
              className="grid size-9 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:text-white"
            >
              <Settings aria-hidden size={16} />
              <span className="sr-only">{t('nav.settings')}</span>
            </Link>
            <button
              type="button"
              title={t('common.signOut')}
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
              className="grid size-9 place-items-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:text-white disabled:opacity-40"
            >
              <LogOut aria-hidden size={16} />
              <span className="sr-only">{t('common.signOut')}</span>
            </button>
          </div>
          <MobileMenu key={pathname} pending={pending} />
        </div>
      </div>
    </header>
  );
}
