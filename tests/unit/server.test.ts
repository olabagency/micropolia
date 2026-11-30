import { describe, expect, it } from 'vitest';
import { assertDevProject } from '../../scripts/dev-project-guard';
import { healthResponse } from '../../supabase/functions/_shared/health';

describe('protection du projet de développement', () => {
  const dev = 'abcdefghijklmnopqrst';
  const other = 'tsrqponmlkjihgfedcba';

  it('accepte uniquement le projet autorisé', () => {
    expect(assertDevProject(dev, `https://${dev}.supabase.co/`)).toBe(dev);
  });

  it.each([
    ['aucun projet autorisé', null, `https://${dev}.supabase.co`],
    ['référence invalide', '--yes', 'https://--yes.supabase.co'],
    ['autre projet', dev, `https://${other}.supabase.co`],
    ['adresse trompeuse', dev, `https://${dev}.supabase.co.exemple.test`],
    ['adresse absente', dev, undefined],
  ])('refuse : %s', (_label, ref, url) => {
    expect(() => assertDevProject(ref, url)).toThrow();
  });
});

describe('fonction health', () => {
  it('répond à GET et refuse les autres méthodes', () => {
    expect(healthResponse('GET')).toEqual({
      status: 200,
      body: { status: 'ok', service: 'micropolia' },
    });
    expect(healthResponse('POST').status).toBe(405);
  });
});
