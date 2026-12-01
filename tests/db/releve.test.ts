import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { as, createDatabase, signUp } from './harness';

let db: PGlite;
let counter = 0;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

async function query<T>(userId: string, sql: string, args: unknown[] = []) {
  return as(db, 'authenticated', userId, async (tx) => (await tx.query<T>(sql, args)).rows);
}
const freshName = () => `Rel${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
async function citizen() {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}
const statement = (who: { userId: string }, id: string) =>
  query<{ kind: string; amount_cents: string; balance_after_cents: string }>(
    who.userId,
    'select kind, amount_cents, balance_after_cents from public.my_statement($1)',
    [id],
  );

describe('relevé de compte', () => {
  it('liste les mouvements, le plus récent d’abord, avec le solde après chacun', async () => {
    const alice = await citizen();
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
    const rows = await statement(alice, alice.id);
    expect(rows.map((r) => r.kind)).toEqual(['purchase', 'starting_grant']);
    expect(Number(rows[1]!.balance_after_cents)).toBe(5000);
    expect(Number(rows[0]!.amount_cents)).toBe(-Number(item.price_cents));
    expect(Number(rows[0]!.balance_after_cents)).toBe(5000 - Number(item.price_cents));
  });

  it('ne montre jamais le compte d’un autre joueur', async () => {
    const alice = await citizen();
    const bob = await citizen();
    expect(await statement(bob, alice.id)).toEqual([]);
    expect(await statement(alice, alice.id)).toHaveLength(1);
  });

  it('reste fermé aux visiteurs non connectés', async () => {
    const alice = await citizen();
    await expect(
      as(db, 'anon', null, (tx) => tx.query('select * from public.my_statement($1)', [alice.id])),
    ).rejects.toThrow(/permission denied/);
  });
});
