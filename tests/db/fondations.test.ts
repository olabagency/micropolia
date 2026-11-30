import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { applySeed, as, createDatabase, signUp } from './harness';

let db: PGlite;
let alice: string;
let bob: string;

beforeAll(async () => {
  db = await createDatabase();
  alice = await signUp(db);
  bob = await signUp(db);
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    bob,
  ]);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('porte 18+', () => {
  it.each([
    ['métadonnées absentes', null],
    ['attestation absente', {}],
    ['attestation refusée', { adult_attested: false }],
    ['texte au lieu du booléen', { adult_attested: 'true' }],
  ])('refuse une inscription : %s', async (_label, metadata) => {
    const count = () => db.query<{ n: number }>('select count(*)::int as n from auth.users');
    const before = (await count()).rows[0]!.n;
    await expect(signUp(db, metadata)).rejects.toThrow('adult_attestation_required');
    expect((await count()).rows[0]!.n).toBe(before);
  });

  it('crée le compte avec une date et une méthode fixées par le serveur', async () => {
    const id = await signUp(db, {
      adult_attested: true,
      adult_attested_at: '2001-01-01',
      adult_attestation_method: 'fausse',
    });
    const { rows } = await db.query<{ method: string; recent: boolean }>(
      `select adult_attestation_method as method,
              adult_attested_at > now() - interval '1 minute' as recent
       from public.accounts where id = $1`,
      [id],
    );
    expect(rows).toEqual([{ method: 'self_declaration', recent: true }]);
  });

  it('journalise la création, puis détache le journal du compte supprimé', async () => {
    const id = await signUp(db);
    const log = await db.query<{ id: number }>(
      "select id from private.audit_log where account_id = $1 and action = 'account.created'",
      [id],
    );
    expect(log.rows).toHaveLength(1);

    await db.query('delete from auth.users where id = $1', [id]);
    const account = await db.query('select 1 from public.accounts where id = $1', [id]);
    expect(account.rows).toHaveLength(0);
    const detached = await db.query<{ account_id: string | null }>(
      'select account_id from private.audit_log where id = $1',
      [log.rows[0]!.id],
    );
    expect(detached.rows).toEqual([{ account_id: null }]);
  });
});

describe('RLS', () => {
  it('ne montre à un joueur que son compte et ses rôles', async () => {
    const seen = await as(db, 'authenticated', alice, async (tx) => ({
      accounts: (await tx.query('select id from public.accounts')).rows,
      roles: (await tx.query('select role from public.account_roles')).rows,
    }));
    expect(seen).toEqual({ accounts: [{ id: alice }], roles: [] });

    const bobRoles = await as(db, 'authenticated', bob, async (tx) =>
      tx.query('select role from public.account_roles'),
    );
    expect(bobRoles.rows).toEqual([{ role: 'moderator' }]);
  });

  it('réserve les réglages aux comptes existants', async () => {
    const read = (userId: string) =>
      as(db, 'authenticated', userId, async (tx) => tx.query('select key from public.game_config'));
    expect((await read(alice)).rows.length).toBeGreaterThan(0);
    expect((await read('00000000-0000-4000-8000-000000000000')).rows).toEqual([]);
  });

  it.each(['accounts', 'account_roles', 'game_config'])(
    'refuse la lecture anonyme de %s',
    async (table) => {
      await expect(
        as(db, 'anon', null, async (tx) => tx.query(`select * from public.${table}`)),
      ).rejects.toThrow('permission denied');
    },
  );

  it.each(['anon', 'authenticated'] as const)('ferme le schéma private à %s', async (role) => {
    await expect(
      as(db, role, alice, async (tx) => tx.query('select * from private.audit_log')),
    ).rejects.toThrow('permission denied');
  });

  it.each([
    ["insert into public.account_roles (account_id, role) values (auth.uid(), 'admin')"],
    ['update public.accounts set adult_attested_at = now()'],
    ['delete from public.accounts'],
    ["update public.game_config set value = '1'"],
    ['truncate public.game_config'],
  ])('refuse au joueur : %s', async (sql) => {
    await expect(as(db, 'authenticated', alice, async (tx) => tx.query(sql))).rejects.toThrow(
      'permission denied',
    );
  });
});

describe('garde-fous valables pour toutes les migrations', () => {
  it('active RLS sur toutes les tables', async () => {
    const { rows } = await db.query(
      `select n.nspname, c.relname from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
         and not c.relrowsecurity`,
    );
    expect(rows).toEqual([]);
  });

  it("ne donne aucun droit d'écriture aux rôles de l'API", async () => {
    const { rows } = await db.query(
      `select r.role, n.nspname, c.relname, p.privilege
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       cross join (values ('anon'), ('authenticated')) r(role)
       cross join (values ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'),
                          ('REFERENCES'), ('TRIGGER')) p(privilege)
       where n.nspname in ('public', 'private') and c.relkind in ('r', 'p', 'v', 'm')
         and (has_table_privilege(r.role, c.oid, p.privilege)
           or (p.privilege in ('INSERT', 'UPDATE', 'REFERENCES')
             and has_any_column_privilege(r.role, c.oid, p.privilege)))`,
    );
    expect(rows).toEqual([]);
  });

  it('fixe le search_path de toutes les fonctions security definer', async () => {
    const { rows } = await db.query(
      `select n.nspname, p.proname from pg_proc p
       join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and p.prosecdef
         and not exists (
           select 1 from unnest(p.proconfig) as setting where setting like 'search_path=%')`,
    );
    expect(rows).toEqual([]);
  });

  it("ne rend aucune fonction exécutable par défaut par les rôles de l'API", async () => {
    await db.exec(`
      create function public.probe() returns int language sql as 'select 1';
      create function private.probe() returns int language sql as 'select 1';
      create table public.probe_table (id int);
    `);
    try {
      const { rows } = await db.query(
        `select has_function_privilege(r.role, 'public.probe()', 'execute') as public_fn,
                has_function_privilege(r.role, 'private.probe()', 'execute') as private_fn,
                has_table_privilege(r.role, 'public.probe_table', 'select') as table_read
         from (values ('anon'), ('authenticated')) r(role)`,
      );
      const denied = { public_fn: false, private_fn: false, table_read: false };
      expect(rows).toEqual([denied, denied]);
    } finally {
      await db.exec(
        'drop function public.probe(); drop function private.probe(); drop table public.probe_table;',
      );
    }
  });
});

describe('seed', () => {
  it('peut être relancé sans créer de doublon', async () => {
    const count = () =>
      db.query<{ n: number }>('select count(*)::int as n from public.game_config');
    const before = (await count()).rows[0]!.n;
    await applySeed(db);
    expect((await count()).rows[0]!.n).toBe(before);
    expect(before).toBe(3);
  });
});
