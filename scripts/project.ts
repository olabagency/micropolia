// Commandes pour l'unique projet Supabase (la PRODUCTION), sans Docker.
// La cible vient toujours de supabase/project.json, jamais d'un projet « lié ».
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertProject, buildArgs } from './project-guard.ts';

const root = resolve(import.meta.dirname, '..');

function main(): number {
  const [name = '', confirmation] = process.argv.slice(2);
  const envFile = resolve(root, '.env.local');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const project = JSON.parse(readFileSync(resolve(root, 'supabase/project.json'), 'utf8')) as {
    ref: unknown;
  };
  const ref = assertProject(project.ref, process.env.VITE_SUPABASE_URL);
  const args = buildArgs(name, ref, confirmation);

  const captureOutput = name === 'types';
  const result = spawnSync(resolve(root, 'node_modules/.bin/supabase'), args, {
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
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
