import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite, type Transaction } from '@electric-sql/pglite';

const supabaseDir = resolve(import.meta.dirname, '../../supabase');

/**
 * Imite le strict nécessaire de Supabase. Les droits par défaut sont
 * volontairement larges : la migration doit les retirer elle-même.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export async function createDatabase(): Promise<PGlite> {
  const db = await PGlite.create();
  await db.exec(SUPABASE_STUB);
  const migrations = readdirSync(resolve(supabaseDir, 'migrations'))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  for (const file of migrations) {
    await db.exec(readFileSync(resolve(supabaseDir, 'migrations', file), 'utf8'));
  }
  await applySeed(db);
  return db;
}

export async function applySeed(db: PGlite): Promise<void> {
  await db.exec(readFileSync(resolve(supabaseDir, 'seed.sql'), 'utf8'));
}

export async function signUp(db: PGlite, metadata: unknown = { adult_attested: true }) {
  const { rows } = await db.query<{ id: string }>(
    'insert into auth.users (raw_user_meta_data) values ($1::jsonb) returning id',
    [metadata === null ? null : JSON.stringify(metadata)],
  );
  return rows[0]!.id;
}

/** Exécute des requêtes avec le rôle et l'identité que l'API utiliserait. */
export async function as<T>(
  db: PGlite,
  role: 'anon' | 'authenticated',
  userId: string | null,
  run: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? '']);
    await tx.exec(`set local role ${role}`);
    return run(tx);
  }) as Promise<T>;
}
