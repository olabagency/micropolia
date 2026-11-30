import { describe, expect, it } from 'vitest';
import { assertProject, buildArgs, COMMANDS } from '../../scripts/project-guard';
import { healthResponse } from '../../supabase/functions/_shared/health';

describe('protection de la production', () => {
  const ref = 'abcdefghijklmnopqrst';
  const other = 'tsrqponmlkjihgfedcba';

  it('accepte uniquement le projet déclaré et utilisé par l’app', () => {
    expect(assertProject(ref, `https://${ref}.supabase.co/`)).toBe(ref);
  });

  it.each([
    ['référence absente', null, `https://${ref}.supabase.co`],
    ['référence invalide', '--yes', 'https://--yes.supabase.co'],
    ['autre projet', ref, `https://${other}.supabase.co`],
    ['adresse trompeuse', ref, `https://${ref}.supabase.co.exemple.test`],
    ['adresse absente', ref, undefined],
  ])('refuse : %s', (_label, projectRef, url) => {
    expect(() => assertProject(projectRef, url)).toThrow();
  });

  it.each(['push', 'config', 'functions'])('exige la référence recopiée pour %s', (name) => {
    expect(() => buildArgs(name, ref)).toThrow('PRODUCTION');
    expect(() => buildArgs(name, ref, other)).toThrow('PRODUCTION');
    expect(buildArgs(name, ref, ref)).toContain(`--remote=${ref}`);
  });

  it.each(['plan', 'config-diff', 'types'])('%s ne valide jamais une écriture', (name) => {
    expect(buildArgs(name, ref)).not.toContain('--yes');
  });

  it("n'autorise aucune commande qui efface des données", () => {
    for (const name of ['reset', 'toString', '']) {
      expect(() => buildArgs(name, ref, ref)).toThrow('Usage');
    }
    const args = Object.values(COMMANDS).flatMap((command) => command.args);
    expect(args).not.toContain('reset');
    expect(args).not.toContain('--prune');
    expect(COMMANDS.plan?.args).toContain('--dry-run');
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
