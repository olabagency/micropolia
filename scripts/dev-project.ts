// Commandes pour le projet Supabase de développement, sans Docker.
// La cible vient toujours de supabase/dev-project.json, jamais d'un projet « lié ».
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { assertDevProject } from './dev-project-guard.ts';

const root = resolve(import.meta.dirname, '..');
const cli = resolve(root, 'node_modules/.bin/supabase');

const COMMANDS: Record<string, (remote: string) => string[]> = {
  plan: (remote) => ['db', 'push', '--dry-run', '--include-seed', remote],
  push: (remote) => ['db', 'push', '--include-seed', remote],
  reset: (remote) => ['db', 'reset', remote],
  functions: (remote) => ['functions', 'deploy', '--use-api', remote],
  config: (remote) => ['config', 'push', remote],
  types: (remote) => ['gen', 'types', 'typescript', '--schema', 'public', remote],
};

async function main(): Promise<number> {
  const name = process.argv[2] ?? '';
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!command || process.argv.length > 3) {
    console.error(`Usage : npm run dev-project -- <${Object.keys(COMMANDS).join('|')}>`);
    return 1;
  }

  const envFile = resolve(root, '.env.local');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const { ref: allowedRef } = JSON.parse(
    readFileSync(resolve(root, 'supabase/dev-project.json'), 'utf8'),
  ) as { ref: unknown };
  const ref = assertDevProject(allowedRef, process.env.VITE_SUPABASE_URL);

  if (name === 'reset') {
    console.log(`Toutes les données du projet de développement ${ref} seront supprimées.`);
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await prompt.question('Recopie sa référence pour confirmer : ');
    prompt.close();
    if (answer.trim() !== ref) {
      console.error('Remise à zéro annulée.');
      return 1;
    }
  }

  const captureOutput = name === 'types';
  const result = spawnSync(cli, command(`--remote=${ref}`), {
    cwd: root,
    encoding: 'utf8',
    stdio: ['inherit', captureOutput ? 'pipe' : 'inherit', 'inherit'],
  });
  if (result.error) throw result.error;
  if (captureOutput && result.status === 0) {
    writeFileSync(resolve(root, 'src/lib/database.types.ts'), result.stdout);
    console.log('src/lib/database.types.ts mis à jour.');
  }
  return result.status ?? 1;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
