import { describe, expect, it } from 'vitest';
import { isComaPage } from './coma';

describe('pages ouvertes dans le coma', () => {
  it('laisse la page de coma, la FAQ et les paramètres', () => {
    for (const path of ['/coma', '/faq', '/parametres', '/coma/'])
      expect(isComaPage(path)).toBe(true);
  });
  it('bloque tout le reste', () => {
    for (const path of ['/', '/travail', '/profil', '/place', '/moderation', '/faq/x']) {
      expect(isComaPage(path)).toBe(false);
    }
  });
});
