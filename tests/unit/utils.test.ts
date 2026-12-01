import { expect, it } from 'vitest';
import { cn } from '@/lib/utils';

it('assemble les classes et garde la dernière en cas de conflit Tailwind', () => {
  const hidden = Number('0') > 1;
  expect(cn('p-2', hidden && 'hidden', 'text-sm')).toBe('p-2 text-sm');
  expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4');
  expect(cn('bg-card', undefined, ['rounded-control', { 'shadow-card': true }])).toBe(
    'bg-card rounded-control shadow-card',
  );
});
