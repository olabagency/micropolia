import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { as, createDatabase, signUp } from './harness';

let db: PGlite;
let counter = 0;
type Who = { userId: string; id: string };
let alice: Who;
let bob: Who;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

async function query<T>(userId: string, sql: string, args: unknown[] = []) {
  return as(db, 'authenticated', userId, async (tx) => (await tx.query<T>(sql, args)).rows);
}
const freshName = () => `Obj${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

async function citizen(): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

type State = {
  points: number;
  total_points: number;
  level: number;
  level_key: string;
  next_level_key: string | null;
  next_min_points: number | null;
  objectives: { key: string; completed_at: string | null }[];
};
const state = async (who: Who) =>
  (await query<{ s: State }>(who.userId, 'select public.citizenship_state($1) as s', [who.id]))[0]!
    .s;
const done = async (who: Who) =>
  (await state(who)).objectives.filter((o) => o.completed_at).map((o) => o.key);

beforeEach(async () => {
  alice = await citizen();
  bob = await citizen();
});

describe('objectifs et niveaux', () => {
  it('démarre sans objectif, au niveau de nouveau venu', async () => {
    const s = await state(alice);
    expect(s).toMatchObject({
      points: 0,
      total_points: 7,
      level: 1,
      level_key: 'newcomer',
      next_level_key: 'resident',
      next_min_points: 2,
    });
    expect(s.objectives.map((o) => o.key)).toEqual([
      'job',
      'earn',
      'housing',
      'shop',
      'sale',
      'profile',
      'comment',
    ]);
  });

  it('valide chaque objectif d’après ce que le joueur a fait', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    expect(await done(alice)).toEqual(['job']);

    await db.query("select private.pay_daily_salaries(now() + interval '2 days')");
    expect(await done(alice)).toEqual(['job', 'earn']);

    await query(alice.userId, "select public.move_in($1, 'dorm', 500)", [alice.id]);
    const item = (
      await db.query<{ key: string; price_cents: string }>(
        'select key, price_cents from public.items where on_sale order by sort_order limit 1',
      )
    ).rows[0]!;
    await query(alice.userId, 'select public.buy_item($1, $2, $3)', [
      alice.id,
      item.key,
      Number(item.price_cents),
    ]);
    await db.query(
      "insert into public.service_sales (job_key, provider_id, buyer_id, price_cents) values ('clerk', $1, $2, 500)",
      [alice.id, bob.id],
    );
    expect(await done(alice)).toEqual(['job', 'earn', 'housing', 'shop', 'sale']);
    expect((await state(alice)).level_key).toBe('citizen');

    await query(alice.userId, "select public.save_profile_draft($1, 'dawn', null, 'Bonjour')", [
      alice.id,
    ]);
    await query(alice.userId, 'select public.publish_profile($1)', [alice.id]);
    await query(bob.userId, "select public.save_profile_draft($1, 'dawn', null, 'Salut')", [
      bob.id,
    ]);
    await query(bob.userId, 'select public.publish_profile($1)', [bob.id]);
    await query(alice.userId, 'select public.post_comment($1, $2, $3)', [
      alice.id,
      bob.id,
      'Bravo',
    ]);
    const final = await state(alice);
    expect(final.points).toBe(7);
    expect(final).toMatchObject({ level_key: 'notable', next_level_key: null });
  });

  it('garde un objectif validé, avec sa date', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    const first = (await state(alice)).objectives[0]!.completed_at;
    await db.query('delete from public.character_work where character_id = $1', [alice.id]);
    expect((await state(alice)).objectives[0]!.completed_at).toBe(first);
  });

  it('met les objectifs à jour avec le signal de présence et montre le rang aux autres', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    await query(alice.userId, "select public.move_in($1, 'dorm', 500)", [alice.id]);
    await query(alice.userId, 'select public.touch_presence($1)', [alice.id]);
    await query(bob.userId, 'select public.touch_presence($1)', [bob.id]);
    const rows = await query<{ character_id: string; rank_key: string }>(
      bob.userId,
      'select character_id, rank_key from public.online_players()',
    );
    expect(rows.find((r) => r.character_id === alice.id)?.rank_key).toBe('resident');
    expect(rows.find((r) => r.character_id === bob.id)?.rank_key).toBe('newcomer');
  });

  it('refuse l’état d’un autre joueur et ferme l’accès aux tables', async () => {
    await expect(state({ ...bob, id: alice.id })).rejects.toThrow('character_not_found');
    for (const table of ['objectives', 'citizenship_levels', 'character_objectives']) {
      await expect(query(bob.userId, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      query(
        bob.userId,
        "insert into public.character_objectives (character_id, objective_key) values ($1, 'job')",
        [bob.id],
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
