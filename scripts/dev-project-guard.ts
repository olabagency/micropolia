const REF_PATTERN = /^[a-z]{20}$/;

/**
 * Renvoie la référence du projet de développement, ou refuse.
 * Elle doit être dans `supabase/dev-project.json` (versionné) et
 * correspondre au projet que l'app utilise en local.
 */
export function assertDevProject(allowedRef: unknown, supabaseUrl: string | undefined): string {
  if (typeof allowedRef !== 'string' || !REF_PATTERN.test(allowedRef)) {
    throw new Error(
      'Aucun projet de développement autorisé : renseigne "ref" dans supabase/dev-project.json.',
    );
  }
  if (supabaseUrl?.replace(/\/$/, '') !== `https://${allowedRef}.supabase.co`) {
    throw new Error(
      'VITE_SUPABASE_URL (.env.local) ne correspond pas au projet de développement autorisé.',
    );
  }
  return allowedRef;
}
