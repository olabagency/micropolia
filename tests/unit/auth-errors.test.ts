import { expect, it } from 'vitest';
import { authErrorKey } from '../../src/features/auth/authErrors';

it("traduit les codes connus et masque tous les autres détails d'erreur", () => {
  expect(authErrorKey('invalid_credentials')).toBe('errors.invalid_credentials');
  expect(authErrorKey('over_email_send_rate_limit')).toBe('errors.rate_limited');
  expect(authErrorKey('code_inconnu')).toBe('errors.unknown');
  expect(authErrorKey('toString')).toBe('errors.unknown');
  expect(authErrorKey(undefined)).toBe('errors.unknown');
});
