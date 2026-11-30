import { PGlite } from '@electric-sql/pglite';
import seed from '../../supabase/seed.sql?raw';
import stub from '../../supabase/local/stub.sql?raw';

const migrations = import.meta.glob<string>('../../supabase/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const scripts = [
  stub,
  ...Object.keys(migrations)
    .sort()
    .map((name) => migrations[name]!),
  seed,
];

/** Change dès que le schéma change : la base locale repart alors de zéro. */
function fingerprint(): string {
  let hash = 5381;
  for (const char of scripts.join('\n')) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return hash.toString(36);
}

export const databaseName = () => `micropolia-local-${fingerprint()}`;

/** Ouvre la base locale et la prépare avec les vraies migrations si elle est neuve. */
export async function openDatabase(dataDir: string): Promise<PGlite> {
  const db = await PGlite.create(dataDir);
  const { rows } = await db.query<{ ready: boolean }>(
    "select to_regclass('public.accounts') is not null as ready",
  );
  if (!rows[0]!.ready) {
    // Tout ou rien : une préparation interrompue ne laisse pas une base à moitié faite.
    await db.transaction(async (tx) => {
      for (const script of scripts) await tx.exec(script);
    });
  }
  return db;
}
