import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite, type Transaction } from '@electric-sql/pglite';

const supabaseDir = resolve(import.meta.dirname, '../../supabase');

export async function createDatabase(): Promise<PGlite> {
  const db = await PGlite.create();
  await db.exec(readFileSync(resolve(supabaseDir, 'local/stub.sql'), 'utf8'));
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
