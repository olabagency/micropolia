import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { as, createDatabase, signUp } from './harness';

let db: PGlite;
let counter = 0;
type Who = { userId: string; id: string };
let alice: Who;
let bob: Who;
let mod: Who;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

async function query<T>(userId: string, sql: string, args: unknown[] = []) {
  return as(db, 'authenticated', userId, async (tx) => (await tx.query<T>(sql, args)).rows);
}
const freshName = () => `Mod${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

async function citizen(first = 'Noa'): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    [first, freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

beforeEach(async () => {
  await db.exec('update public.character_work set available_until = null');
  await db.exec('delete from public.content_reports; delete from public.hidden_characters');
  alice = await citizen();
  bob = await citizen();
  mod = await citizen();
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
  await query(bob.userId, "select public.take_job($1, 'clerk')", [bob.id]);
  await query(bob.userId, 'select public.set_service_open($1, true)', [bob.id]);
});

const sees = async () =>
  (
    await query<{ provider_id: string }>(
      alice.userId,
      'select provider_id from public.available_services($1)',
      [alice.id],
    )
  ).map((r) => r.provider_id);
const ask = () =>
  query(alice.userId, "select public.request_service($1, $2, 'clerk', 500)", [alice.id, bob.id]);
const status = async () =>
  (
    await query<{ status: string }>(
      alice.userId,
      'select status from public.my_service_requests($1)',
      [alice.id],
    )
  )[0]?.status;
const setHungry = () =>
  db.query(
    `update public.character_needs set value = 10, updated_at = now()
     where character_id = $1 and need_key = 'satiety'`,
    [alice.id],
  );
const report = (who: Who, target: string, reason = 'name') =>
  query(who.userId, 'select public.report_player($1, $2)', [target, reason]);
const queue = () =>
  query<{ character_id: string; reports: number; reasons: string[]; hidden: boolean }>(
    mod.userId,
    'select character_id, reports::int, reasons, hidden from public.moderation_queue()',
  );
const moderate = (action: string, target = bob.id) =>
  query(mod.userId, 'select public.moderate_character($1, $2)', [target, action]);

describe('noms', () => {
  it.each(['Connard', 'Le Salaud', 'Pétasse', 'Enculé'])('refuse %s', async (first) => {
    await expect(citizen(first)).rejects.toThrow('reserved_name');
  });

  it('ne bloque pas un nom qui contient seulement ces lettres', async () => {
    await expect(citizen('Constance')).resolves.toBeDefined();
  });
});

describe('blocage', () => {
  it.each(['alice', 'bob'])(
    'coupe les échanges dans les deux sens quand %s bloque',
    async (who) => {
      await setHungry();
      await ask();
      const [blocker, target] = who === 'alice' ? [alice, bob] : [bob, alice];
      await query(blocker.userId, 'select public.block_player($1)', [target.id]);
      expect(await status()).toBe('cancelled');
      expect(await sees()).toEqual([]);
      await expect(ask()).rejects.toThrow('service_unavailable');
      const list = await query(blocker.userId, 'select * from public.my_blocks()');
      expect(list).toHaveLength(1);
      expect(await query(target.userId, 'select * from public.my_blocks()')).toEqual([]);
      await query(blocker.userId, 'select public.unblock_player($1)', [target.id]);
      expect(await sees()).toEqual([bob.id]);
    },
  );

  it('refuse de se bloquer soi-même', async () => {
    await expect(query(alice.userId, 'select public.block_player($1)', [alice.id])).rejects.toThrow(
      'player_not_found',
    );
  });
});

describe('signalement et modération', () => {
  it('enregistre un signalement, sans doublon ni motif inventé', async () => {
    await report(alice, bob.id);
    await expect(report(alice, bob.id)).rejects.toThrow('already_reported');
    await expect(report(alice, alice.id)).rejects.toThrow('player_not_found');
    await expect(report(mod, bob.id, 'jaloux')).rejects.toThrow('invalid_reason');
    expect(await queue()).toEqual([
      { character_id: bob.id, reports: 1, reasons: ['name'], hidden: false },
    ]);
  });

  it('limite à 10 signalements par jour', async () => {
    for (let i = 0; i < 10; i++) await report(alice, (await citizen()).id);
    await expect(report(alice, bob.id)).rejects.toThrow('too_many_reports');
  });

  it('place les soupçons de minorité en tête', async () => {
    await report(alice, mod.id);
    await report(bob, mod.id);
    await report(alice, bob.id, 'underage');
    expect((await queue())[0]!.character_id).toBe(bob.id);
  });

  it('masque puis rétablit un personnage, et journalise', async () => {
    await setHungry();
    await ask();
    await report(alice, bob.id);
    await moderate('hide');
    expect(await status()).toBe('cancelled');
    expect(await sees()).toEqual([]);
    await expect(ask()).rejects.toThrow('service_unavailable');
    expect(await queue()).toMatchObject([{ reports: 0, hidden: true }]);
    await moderate('restore');
    expect(await sees()).toEqual([bob.id]);
    expect(await queue()).toEqual([]);
    const log = await db.query<{ action: string }>(
      'select action from private.moderation_actions where target_character_id = $1 order by id',
      [bob.id],
    );
    expect(log.rows.map((r) => r.action)).toEqual(['hide', 'restore']);
  });

  it('réserve la file aux modérateurs, qui ne se jugent pas eux-mêmes', async () => {
    for (const sql of [
      'select * from public.moderation_queue()',
      `select public.moderate_character('${bob.id}', 'hide')`,
    ]) {
      await expect(query(alice.userId, sql)).rejects.toThrow('moderator_required');
    }
    await expect(moderate('hide', mod.id)).rejects.toThrow('own_character');
    await expect(moderate('bannir')).rejects.toThrow('invalid_action');
    for (const sql of [
      'select * from public.content_reports',
      'select * from public.player_blocks',
      'delete from public.hidden_characters',
      'select * from private.moderation_actions',
    ]) {
      await expect(query(alice.userId, sql)).rejects.toThrow('permission denied');
    }
  });
});
