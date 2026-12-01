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
const freshName = () => `Suc${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
async function citizen(): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

type Medal = {
  key: string;
  tier: string;
  target: number;
  value: number;
  unlocked_at: string | null;
};
type State = { unlocked: number; total: number; achievements: Medal[] };
const state = async (who: Who) =>
  (await query<{ s: State }>(who.userId, 'select public.achievements_state($1) as s', [who.id]))[0]!
    .s;
const medal = (s: State, key: string) => s.achievements.find((m) => m.key === key)!;

/** Crédite le compte d'un joueur d'un salaire, par une écriture équilibrée. */
async function credit(who: Who, cents: number) {
  await db.exec(`
    with tx as (insert into public.ledger_transactions (kind) values ('salary') returning id)
    insert into public.ledger_entries (transaction_id, account_id, amount_cents)
    select tx.id, a.id, case when a.kind = 'issuance' then -${cents} else ${cents} end
    from tx, public.ledger_accounts a
    where a.party_id = '${who.id}' or a.kind = 'issuance'`);
}

beforeEach(async () => {
  alice = await citizen();
  bob = await citizen();
});

describe('compteurs de la cité', () => {
  it('donne des totaux : inscrits, actifs et connectés', async () => {
    const before = (
      await query<{ registered: string; active: string; online: string }>(
        alice.userId,
        'select registered, active, online from public.city_counts()',
      )
    )[0]!;
    await query(alice.userId, 'select public.touch_presence($1)', [alice.id]);
    await query(bob.userId, 'select public.touch_presence($1)', [bob.id]);
    await db.query(
      "update public.character_presence set seen_at = now() - interval '3 days' where character_id = $1",
      [bob.id],
    );
    const after = (
      await query<{ registered: string; active: string; online: string }>(
        alice.userId,
        'select registered, active, online from public.city_counts()',
      )
    )[0]!;
    expect(Number(after.registered)).toBeGreaterThanOrEqual(Number(before.registered));
    // Alice est connectée et active ; Bob est actif mais plus connecté.
    expect(Number(after.active) - Number(before.active)).toBe(2);
    expect(Number(after.online) - Number(before.online)).toBe(1);
  });

  it('reste fermé aux visiteurs non connectés', async () => {
    await expect(
      as(db, 'anon', null, (tx) => tx.query('select * from public.city_counts()')),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('succès', () => {
  it('liste les médailles avec leur progression, sans rien d’obtenu au départ', async () => {
    const s = await state(alice);
    expect(s.total).toBe(12);
    expect(s.unlocked).toBe(0);
    expect(s.achievements).toHaveLength(12);
    expect(medal(s, 'saver')).toMatchObject({
      tier: 'bronze',
      target: 10000,
      value: 5000,
      unlocked_at: null,
    });
    expect(medal(s, 'tycoon').tier).toBe('gold');
  });

  it('obtient une médaille quand la cible est atteinte, une seule fois, avec sa date', async () => {
    await credit(alice, 6000);
    const first = await state(alice);
    expect(medal(first, 'saver').unlocked_at).not.toBeNull();
    expect(medal(first, 'wealthy').unlocked_at).toBeNull();
    const again = await state(alice);
    expect(medal(again, 'saver').unlocked_at).toBe(medal(first, 'saver').unlocked_at);
    expect(again.unlocked).toBe(first.unlocked);
  });

  it('plafonne la valeur à la cible et laisse une trace dans le journal', async () => {
    await credit(alice, 20000);
    const s = await state(alice);
    expect(medal(s, 'saver').value).toBe(10000);
    expect(medal(s, 'wealthy').value).toBe(25000);
    const log = await query<{ data: { achievement: string } }>(
      alice.userId,
      "select data from public.my_journal($1) where type = 'achievement'",
      [alice.id],
    );
    expect(log.map((e) => e.data.achievement)).toEqual(['saver']);
  });

  it('compte les gestes envoyés et reçus, les notes et les commentaires', async () => {
    await db.query('update public.interaction_types set cooldown_minutes = 1');
    for (let i = 0; i < 10; i++) {
      await db.query(
        "insert into public.interactions (sender_id, receiver_id, type, created_at) values ($1, $2, 'wave', now() - interval '2 hours')",
        [alice.id, bob.id],
      );
    }
    await query(alice.userId, "select public.add_journal_note($1, 'Une note')", [alice.id]);
    const a = await state(alice);
    expect(medal(a, 'friendly')).toMatchObject({ value: 10 });
    expect(medal(a, 'friendly').unlocked_at).not.toBeNull();
    expect(medal(a, 'chronicler').value).toBe(1);
    const b = await state(bob);
    expect(medal(b, 'popular').value).toBe(10);
    expect(medal(b, 'popular').unlocked_at).not.toBeNull();
  });

  it('se met à jour avec le signal de présence', async () => {
    await db.query(
      "insert into public.service_sales (job_key, provider_id, buyer_id, price_cents) select 'clerk', $1, $2, 500 from generate_series(1, 5)",
      [alice.id, bob.id],
    );
    await query(alice.userId, 'select public.touch_presence($1)', [alice.id]);
    const rows = await db.query<{ n: string }>(
      "select count(*) n from public.character_achievements where character_id = $1 and achievement_key = 'merchant'",
      [alice.id],
    );
    expect(Number(rows.rows[0]!.n)).toBe(1);
  });

  it('ne montre jamais les succès d’un autre joueur et ferme les tables', async () => {
    await expect(state({ ...bob, id: alice.id })).rejects.toThrow('character_not_found');
    for (const table of ['achievements', 'character_achievements']) {
      await expect(query(alice.userId, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      query(
        alice.userId,
        "insert into public.character_achievements (character_id, achievement_key) values ($1, 'saver')",
        [alice.id],
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
