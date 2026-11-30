import type { fr } from '../../i18n/fr';

type ErrorName = keyof typeof fr.errors;

const ERRORS: Record<string, ErrorName> = {
  invalid_credentials: 'invalid_credentials',
  local_unknown_account: 'local_unknown_account',
  email_not_confirmed: 'email_not_confirmed',
  weak_password: 'weak_password',
  email_address_invalid: 'email_address_invalid',
  validation_failed: 'email_address_invalid',
  email_address_not_authorized: 'email_address_not_authorized',
  over_email_send_rate_limit: 'rate_limited',
  over_request_rate_limit: 'rate_limited',
};

/** Traduit un code d'erreur Supabase, sans jamais afficher le message brut. */
export function authErrorKey(code: string | undefined): `errors.${ErrorName}` {
  return `errors.${(code && Object.hasOwn(ERRORS, code) && ERRORS[code]) || 'unknown'}`;
}
