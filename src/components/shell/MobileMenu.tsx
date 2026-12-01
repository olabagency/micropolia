import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Collapse } from '../motion/Collapse';
import { MainMenu } from './MainMenu';

/** Sur petit écran : le menu de gauche s'ouvre sous la barre du haut. Se referme à chaque changement de page. */
export function MobileMenu({ pending }: { pending: number }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={t(open ? 'menu.close' : 'menu.open')}
        onClick={() => setOpen(!open)}
        className="grid size-11 place-items-center rounded-full bg-white/15 text-white"
      >
        {open ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
      </button>
      <div id="mobile-menu" className="absolute inset-x-0 top-full z-30 mt-2">
        <Collapse open={open}>
          <div className="max-h-[calc(100dvh-15rem)] overflow-y-auto rounded-card bg-card p-4 shadow-card">
            <MainMenu pending={pending} />
          </div>
        </Collapse>
      </div>
    </div>
  );
}
