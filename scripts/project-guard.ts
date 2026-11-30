const REF_PATTERN = /^[a-z]{20}$/;

type Command = { writes: boolean; args: string[] };

/**
 * Commandes autorisées sur l'unique projet Supabase, qui est la PRODUCTION.
 * Ne jamais ajouter `db reset`, `--prune` ou une autre commande qui efface des données.
 */
export const COMMANDS: Record<string, Command> = {
  plan: { writes: false, args: ['db', 'push', '--dry-run', '--include-seed'] },
  'config-diff': { writes: false, args: ['config', 'diff'] },
  types: { writes: false, args: ['gen', 'types', 'typescript', '--schema', 'public'] },
  push: { writes: true, args: ['db', 'push', '--include-seed'] },
  config: { writes: true, args: ['config', 'push'] },
  functions: { writes: true, args: ['functions', 'deploy', '--use-api'] },
};

/** Renvoie la référence versionnée si l'app locale utilise le même projet, sinon refuse. */
export function assertProject(ref: unknown, supabaseUrl: string | undefined): string {
  if (typeof ref !== 'string' || !REF_PATTERN.test(ref)) {
    throw new Error('Référence absente ou invalide dans supabase/project.json.');
  }
  if (supabaseUrl?.replace(/\/$/, '') !== `https://${ref}.supabase.co`) {
    throw new Error('VITE_SUPABASE_URL (.env.local) ne correspond pas à supabase/project.json.');
  }
  return ref;
}

/** Prépare les arguments de la CLI. Toute écriture exige de recopier la référence. */
export function buildArgs(name: string, ref: string, confirmation?: string): string[] {
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!command) {
    throw new Error(`Usage : npm run project -- <${Object.keys(COMMANDS).join('|')}> [référence]`);
  }
  if (!command.writes) return [...command.args, `--remote=${ref}`];
  if (confirmation !== ref) {
    throw new Error(
      `« ${name} » modifie la PRODUCTION. Pour confirmer : npm run project -- ${name} <référence>`,
    );
  }
  // La référence recopiée sert de confirmation : la CLI ne pose pas d'autre question.
  return [...command.args, `--remote=${ref}`, '--yes'];
}
