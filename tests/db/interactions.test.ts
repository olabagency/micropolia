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
const freshName = () => `Ges${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
async function citizen(): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

beforeEach(async () => {
  alice = await citizen();
  bob = await citizen();
  mod = await citizen();
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
});

const send = (from: Who, to: Who, type = 'hug') =>
  query(from.userId, 'select public.send_interaction($1, $2, $3)', [from.id, to.id, type]);
const state = (from: Who, to: Who) =>
  query<{ type: string; total: string; available_at: string | null; open: boolean }>(
    from.userId,
    'select type, total, available_at, open from public.interaction_state($1, $2)',
    [from.id, to.id],
  );
const entry =
  (type: string) => (rows: { type: string; total: string; available_at: string | null }[]) =>
    rows.find((r) => r.type === type)!;

describe('gestes amicaux', () => {
  it('liste les gestes du catalogue avec leur compteur', async () => {
    const rows = await state(alice, bob);
    expect(rows.map((r) => r.type)).toEqual(['wave', 'hug', 'kiss', 'high_five', 'cheer']);
    expect(rows.every((r) => Number(r.total) === 0 && r.available_at === null && r.open)).toBe(
      true,
    );
  });

  it('envoie un geste, compte chez le destinataire et fixe le délai avant de le refaire', async () => {
    const rows = await send(alice, bob, 'kiss');
    expect(rows).toHaveLength(1);
    const kiss = entry('kiss')(await state(alice, bob));
    expect(Number(kiss.total)).toBe(1);
    expect(Date.parse(kiss.available_at!)).toBeGreaterThan(Date.now() + 59 * 60_000);
    // Un autre citoyen voit le compteur, mais pas mon délai.
    const seenByMod = entry('kiss')(await state(mod, bob));
    expect(Number(seenByMod.total)).toBe(1);
    expect(seenByMod.available_at).toBeNull();
    // Le même geste est refusé pendant le délai ; un autre geste passe.
    await expect(send(alice, bob, 'kiss')).rejects.toThrow('cooldown');
    await send(alice, bob, 'hug');
  });

  it('rouvre le geste une fois le délai écoulé', async () => {
    await send(alice, bob, 'wave');
    await db.query("update public.interactions set created_at = now() - interval '16 minutes'");
    await send(alice, bob, 'wave');
    expect(Number(entry('wave')(await state(alice, bob)).total)).toBe(2);
  });

  it('refuse un geste inconnu, à soi-même, à un inconnu ou depuis le personnage d’un autre', async () => {
    await expect(send(alice, bob, 'slap')).rejects.toThrow('unknown_type');
    await expect(send(alice, alice)).rejects.toThrow('player_not_found');
    await expect(
      query(alice.userId, 'select public.send_interaction($1, $2, $3)', [
        alice.id,
        '00000000-0000-0000-0000-000000000000',
        'hug',
      ]),
    ).rejects.toThrow('player_not_found');
    await expect(send({ ...alice, id: bob.id }, mod)).rejects.toThrow('character_not_found');
  });

  it('respecte le refus du destinataire', async () => {
    await query(bob.userId, 'select public.set_interactions_open($1, false)', [bob.id]);
    expect(
      (
        await query<{ v: boolean }>(bob.userId, 'select public.my_interactions_open($1) as v', [
          bob.id,
        ])
      )[0]!.v,
    ).toBe(false);
    expect((await state(alice, bob)).every((r) => !r.open)).toBe(true);
    await expect(send(alice, bob)).rejects.toThrow('interactions_closed');
    await query(bob.userId, 'select public.set_interactions_open($1, true)', [bob.id]);
    await send(alice, bob);
  });

  it('refuse entre joueurs bloqués et vers un personnage masqué', async () => {
    await query(bob.userId, 'select public.block_player($1)', [alice.id]);
    await expect(send(alice, bob)).rejects.toThrow('player_not_found');
    await expect(send(bob, alice)).rejects.toThrow('player_not_found');
    await query(bob.userId, 'select public.unblock_player($1)', [alice.id]);
    await query(mod.userId, "select public.moderate_character($1, 'hide')", [bob.id]);
    await expect(send(alice, bob)).rejects.toThrow('player_not_found');
    expect(await state(alice, bob)).toEqual([]);
  });

  it('limite à 40 gestes par jour', async () => {
    await db.query('update public.interaction_types set cooldown_minutes = 1');
    await db.query(
      `insert into public.interactions (sender_id, receiver_id, type)
       select $1, $2, 'wave' from generate_series(1, 40)`,
      [alice.id, bob.id],
    );
    await db.query("update public.interactions set created_at = now() - interval '2 hours'");
    await expect(send(alice, mod, 'hug')).rejects.toThrow('too_many_interactions');
    await db.query("update public.interactions set created_at = now() - interval '25 hours'");
    await send(alice, mod, 'hug');
    await db.query(
      "update public.interaction_types set cooldown_minutes = 60 where key in ('hug', 'kiss')",
    );
  });

  it('laisse une trace dans le journal des deux joueurs', async () => {
    await send(alice, bob, 'hug');
    const mine = await query<{ type: string; data: { interaction: string }; other_id: string }>(
      alice.userId,
      "select type, data, other_id from public.my_journal($1) where type like 'interaction%'",
      [alice.id],
    );
    expect(mine[0]).toMatchObject({
      type: 'interaction_sent',
      data: { interaction: 'hug' },
      other_id: bob.id,
    });
    const theirs = await query<{ type: string; other_id: string }>(
      bob.userId,
      "select type, other_id from public.my_journal($1) where type like 'interaction%'",
      [bob.id],
    );
    expect(theirs[0]).toMatchObject({ type: 'interaction_received', other_id: alice.id });
  });

  it('ferme les tables et les écritures directes', async () => {
    for (const table of ['interactions', 'interaction_types']) {
      await expect(query(alice.userId, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      query(
        alice.userId,
        "insert into public.interactions (sender_id, receiver_id, type) values ($1, $2, 'hug')",
        [alice.id, bob.id],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, 'anon', null, (tx) =>
        tx.query('select * from public.interaction_state($1, $2)', [alice.id, bob.id]),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
