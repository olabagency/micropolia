import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { HOME_KEYS, type HousingState } from '../../src/features/housing/state';
import { as, createDatabase, signUp } from './harness';

let db: PGlite;
let player: string;
let character: string;
let counter = 0;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

beforeEach(async () => {
  await db.exec('delete from public.leases');
  player = await signUp(db);
  const name = `Toit${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
  character = await call<string>('create_character', ['Noa', name, JSON.stringify(DEFAULT_AVATAR)]);
});

async function call<T = unknown>(name: string, args: unknown[], userId = player): Promise<T> {
  return as(db, 'authenticated', userId, async (tx) => {
    const marks = args.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await tx.query<{ result: T }>(
      `select public.${name}(${marks}) as result`,
      args,
    );
    return rows[0]!.result;
  });
}
const state = async () => (await call<HousingState>('housing_state', [character]))!;
const balance = async () =>
  (await call<{ balance_cents: number }>('economy_state', [character])).balance_cents;
/** Passe `days` minuits d'un coup. */
const midnight = (days: number) =>
  db.query('select private.run_midnight(now() + make_interval(days => $1))', [days]);

describe('logement', () => {
  it('propose les logements connus de l’app', async () => {
    const initial = await state();
    expect(initial.homes.map((h) => h.key)).toEqual([...HOME_KEYS]);
    expect(initial).toMatchObject({ current: null, debt_cents: 0 });
  });

  it('fait payer l’entrée puis chaque minuit, une seule fois', async () => {
    await call('move_in', [character, 'studio', 1000]);
    expect(await balance()).toBe(4000);
    await midnight(0);
    expect(await balance()).toBe(4000);
    await midnight(1);
    await midnight(1);
    expect(await balance()).toBe(3000);
    await expect(call('move_in', [character, 'studio', 1000])).rejects.toThrow('already_home');
  });

  it('verse le salaire avant de prélever le loyer', async () => {
    await call('move_in', [character, 'flat', 1800]);
    await call('take_job', [character, 'clerk']);
    await db.query(`update public.leases set paid_through = paid_through where character_id = $1`, [
      character,
    ]);
    await midnight(1);
    expect(await balance()).toBe(5000 - 1800 + 2000 - 1800);
  });

  it('note les impayés, expulse au troisième et garde la dette', async () => {
    await call('move_in', [character, 'flat', 1800]);
    await midnight(1); // 3200 → 1400
    await midnight(2);
    expect(await state()).toMatchObject({ current: 'flat', unpaid_days: 1, debt_cents: 1800 });
    await midnight(4);
    expect(await state()).toMatchObject({ current: null, debt_cents: 5400 });
    expect(await balance()).toBe(1400);
    await expect(call('move_in', [character, 'dorm', 500])).rejects.toThrow('rent_debt');
    await expect(call('pay_rent_debt', [character])).rejects.toThrow('not_enough_money');
  });

  it('permet de rembourser puis de se reloger', async () => {
    await call('move_in', [character, 'flat', 1800]);
    await midnight(1);
    await midnight(2);
    await call('take_job', [character, 'courier']);
    await midnight(3);
    expect((await state()).debt_cents).toBeGreaterThan(0);
    await call('pay_rent_debt', [character]);
    expect(await state()).toMatchObject({ debt_cents: 0, unpaid_days: 0 });
    await expect(call('pay_rent_debt', [character])).rejects.toThrow('no_debt');
  });

  it('offre un repos chez soi avec un délai que le déménagement ne remet pas à zéro', async () => {
    await expect(call('rest_at_home', [character])).rejects.toThrow('no_home');
    await call('move_in', [character, 'dorm', 500]);
    await db.query(
      `update public.character_needs set value = 10, updated_at = now() where character_id = $1`,
      [character],
    );
    await call('rest_at_home', [character]);
    const { needs } = await call<{ needs: { key: string; value: number }[] }>('character_state', [
      character,
    ]);
    expect(needs.find((n) => n.key === 'energy')!.value).toBe(50);
    await call('move_out', [character]);
    await call('move_in', [character, 'studio', 1000]);
    await expect(call('rest_at_home', [character])).rejects.toThrow('action_cooling_down');
    await expect(call('move_in', [character, 'flat', 1])).rejects.toThrow('price_changed');
    await expect(call('move_in', [character, 'palais', 1])).rejects.toThrow('unknown_home');
  });

  it('protège le logement des autres', async () => {
    const other = await signUp(db);
    expect(await call('housing_state', [character], other)).toBeNull();
    for (const [name, args] of [
      ['move_in', [character, 'dorm', 500]],
      ['move_out', [character]],
      ['pay_rent_debt', [character]],
      ['rest_at_home', [character]],
    ] as const) {
      await expect(call(name, [...args], other)).rejects.toThrow('character_not_found');
    }
    for (const sql of [
      'update public.housing_types set daily_rent_cents = 1',
      'delete from public.rent_arrears',
      "update public.leases set paid_through = '2999-01-01'",
      'select private.run_midnight()',
    ]) {
      await expect(as(db, 'authenticated', player, async (tx) => tx.query(sql))).rejects.toThrow(
        'permission denied',
      );
    }
  });
});
