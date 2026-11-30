import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { ACTION_KEYS, NEED_KEYS, type CharacterState } from '../../src/features/needs/state';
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
  player = await signUp(db);
  const name = `Besoin${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
  character = await as(db, 'authenticated', player, async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      "select public.create_character('Noa', $1, $2::jsonb) as id",
      [name, JSON.stringify(DEFAULT_AVATAR)],
    );
    return rows[0]!.id;
  });
});

async function state(userId = player, id = character) {
  return as(db, 'authenticated', userId, async (tx) => {
    const { rows } = await tx.query<{ state: CharacterState | null }>(
      'select public.character_state($1) as state',
      [id],
    );
    return rows[0]!.state;
  });
}

const values = async () =>
  Object.fromEntries((await state())!.needs.map((need) => [need.key, need.value]));
const action = async (key: string) => (await state())!.actions.find((a) => a.key === key)!;
const perform = (key: string, userId = player) =>
  as(db, 'authenticated', userId, async (tx) =>
    tx.query('select public.perform_action($1, $2)', [character, key]),
  );
/** Fait comme si `hours` heures avaient passé pour ce personnage. */
const wait = async (hours: number) => {
  await db.query(
    `update public.character_needs set updated_at = updated_at - make_interval(hours => $1)
     where character_id = $2`,
    [hours, character],
  );
  await db.query(
    `update public.action_cooldowns set available_at = available_at - make_interval(hours => $1)
     where character_id = $2`,
    [hours, character],
  );
};

describe('besoins vitaux', () => {
  it('donne les cinq besoins et les actions connues par l’app', async () => {
    const initial = (await state())!;
    expect(initial.needs.map((n) => n.key)).toEqual([...NEED_KEYS]);
    expect(initial.actions.map((a) => a.key)).toEqual([...ACTION_KEYS]);
    expect(await values()).toEqual({
      energy: 80,
      satiety: 70,
      hygiene: 85,
      morale: 70,
      health: 100,
    });
  });

  it('les fait baisser avec le temps, sans descendre sous zéro', async () => {
    await wait(10);
    expect(await values()).toEqual({
      energy: 50,
      satiety: 30,
      hygiene: 65,
      morale: 60,
      health: 100,
    });
    await wait(1000);
    expect(await values()).toEqual({ energy: 0, satiety: 0, hygiene: 0, morale: 0, health: 100 });
    expect((await state())!.needs.find((n) => n.key === 'energy')!.low).toBe(true);
  });

  it('applique une action puis impose un délai', async () => {
    await wait(10);
    await perform('nap');
    expect((await values()).energy).toBe(85);
    expect((await action('nap')).available_at).not.toBeNull();
    await expect(perform('nap')).rejects.toThrow('action_cooling_down');
    await wait(2);
    expect((await action('nap')).available_at).toBeNull();
    await perform('nap');
    expect((await values()).energy).toBe(100);
  });

  it('bloque une action quand un besoin est trop bas', async () => {
    await wait(21); // énergie : 80 - 63 = 17
    expect((await action('walk')).blocked_by).toBe('energy');
    await expect(perform('walk')).rejects.toThrow('need_too_low');
    expect((await values()).morale).toBe(49);
    await perform('nap');
    await perform('walk');
    expect(await values()).toMatchObject({ energy: 42, morale: 64 });
  });

  it('refuse une action inutile, sans lancer son délai', async () => {
    await db.query(
      "update public.character_needs set value = 100 where character_id = $1 and need_key = 'hygiene'",
      [character],
    );
    await expect(perform('wash')).rejects.toThrow('nothing_to_gain');
    expect((await action('wash')).available_at).toBeNull();
    await expect(perform('voler')).rejects.toThrow('unknown_action');
  });

  it('protège les personnages des autres', async () => {
    const other = await signUp(db);
    expect(await state(other)).toBeNull();
    await expect(perform('nap', other)).rejects.toThrow('character_not_found');
    await expect(
      as(db, 'anon', null, async (tx) =>
        tx.query('select public.character_state($1)', [character]),
      ),
    ).rejects.toThrow('permission denied');
    for (const sql of [
      'update public.character_needs set value = 100',
      'delete from public.action_cooldowns',
      'update public.need_types set decay_per_hour = 0',
    ]) {
      await expect(as(db, 'authenticated', player, async (tx) => tx.query(sql))).rejects.toThrow(
        'permission denied',
      );
    }
  });
});
