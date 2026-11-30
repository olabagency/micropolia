/** Même valeur que `minimum_password_length` dans supabase/config.jsonc. */
export const MIN_PASSWORD_LENGTH = 10;

/** Adresse à autoriser dans supabase/config.jsonc. */
export function confirmationUrl(): string {
  return `${window.location.origin}/auth/confirmation`;
}
