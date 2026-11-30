import type { ReactNode } from 'react';
import { ThemePicker } from '../features/theme/ThemePicker';
import { Logo } from './Logo';
import { Card } from './ui';

/** Page sans navigation : inscription, connexion, messages. */
export function CenteredPage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <ThemePicker />
      </header>
      <main className="my-auto">
        <Card>
          <h1 className="mb-4 text-2xl">{title}</h1>
          <div className="grid gap-5">{children}</div>
        </Card>
      </main>
    </div>
  );
}
