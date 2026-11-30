import { Banknote, Crown, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AvatarImage } from '../features/character/AvatarImage';
import { DEFAULT_AVATAR, type Avatar } from '../features/character/avatar';
import { ThemePicker } from '../features/theme/ThemePicker';
import { Logo } from './Logo';
import { Card } from './ui';

const PITCH: { key: 'life' | 'power' | 'city'; icon: LucideIcon }[] = [
  { key: 'life', icon: Banknote },
  { key: 'power', icon: Crown },
  { key: 'city', icon: Users },
];

const SHOWCASE: Avatar[] = [
  { ...DEFAULT_AVATAR, glasses: 'bold', eyeColor: 'blue', mouth: 'grin' },
  {
    ...DEFAULT_AVATAR,
    body: 'female',
    skin: 'cocoa',
    hair: 'curly',
    hairColor: 'black',
    mouth: 'full',
    underwearColor: 'teal',
    background: 'mint',
  },
  {
    ...DEFAULT_AVATAR,
    body: 'female',
    skin: 'porcelain',
    hair: 'ponytail',
    hairColor: 'red',
    eyeColor: 'green',
    details: 'freckles',
    background: 'peach',
  },
];

type Props = { title: string; top?: ReactNode; children: ReactNode };

/** Pages d'arrivée : formulaire seul sur mobile, présentation de la cité à côté sur grand écran. */
export function AuthLayout({ title, top, children }: Props) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,28rem)] lg:gap-10">
      <aside className="relative hidden overflow-hidden rounded-card bg-brand p-10 text-white shadow-card lg:flex lg:flex-col lg:justify-between">
        <Skyline />
        <div className="relative grid gap-3">
          <p className="text-sm font-semibold">{t('pitch.eyebrow')}</p>
          <p className="font-title text-4xl leading-tight font-extrabold text-balance">
            {t('pitch.title')}
          </p>
        </div>
        <ul className="relative my-8 grid gap-5">
          {PITCH.map(({ key, icon: Icon }) => (
            <li key={key} className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-control bg-white/20">
                <Icon aria-hidden size={22} />
              </span>
              <span>
                <span className="block font-semibold">{t(`pitch.${key}Title`)}</span>
                <span className="block text-sm">{t(`pitch.${key}Body`)}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="relative grid gap-4">
          <div className="flex -space-x-3">
            {SHOWCASE.map((avatar, index) => (
              <AvatarImage
                key={index}
                avatar={avatar}
                view="face"
                className="size-20 rounded-full border-4 border-white"
              />
            ))}
          </div>
          <p className="text-sm">{t('pitch.status')}</p>
        </div>
      </aside>

      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <ThemePicker />
        </header>
        <main className="my-auto grid gap-5">
          {top}
          <Card>
            <h1 className="mb-4 text-2xl">{title}</h1>
            <div className="grid gap-5">{children}</div>
          </Card>
        </main>
      </div>
    </div>
  );
}

export function Skyline() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 200"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-40 w-full text-white/10"
      fill="currentColor"
    >
      <path d="M0 200v-70h40v-24h46v50h42V70h60v80h48v-40h66v54h40V50h54v96h52v-52h62v34h40v-66h50v138Z" />
      <circle cx="520" cy="60" r="46" />
    </svg>
  );
}
