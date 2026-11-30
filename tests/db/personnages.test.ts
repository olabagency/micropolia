import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AVATAR_LAYERS, AVATAR_OPTIONS, DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { cleanName, isValidName } from '../../src/features/character/names';
import { as, createDatabase, signUp } from './harness';

let db: PGlite;
let player: string;
let counter = 0;

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(async () => {
  await db?.close();
});

beforeEach(async () => {
  player = await signUp(db);
});

/** Un nom de famille différent à chaque appel (lettres uniquement). */
const freshName = () =>
  `Test${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

type Input = { first?: string; last?: string; avatar?: unknown };

function create(userId: string, input: Input = {}) {
  const { first = 'Léa', last = freshName() } = input;
  const avatar = 'avatar' in input ? input.avatar : DEFAULT_AVATAR;
  return as(db, 'authenticated', userId, async (tx) => {
    const { rows } = await tx.query<{ id: string }>(
      'select public.create_character($1, $2, $3::jsonb) as id',
      [first, last, JSON.stringify(avatar)],
    );
    return rows[0]!.id;
  });
}

const mine = (userId: string) =>
  as(db, 'authenticated', userId, async (tx) =>
    tx.query<{ id: string; first_name: string; age: number; days: number }>(
      `select id, first_name, age,
              (extract(epoch from (next_birthday_at - now())) / 86400)::float as days
       from public.my_characters()`,
    ),
  );

describe('création de personnage', () => {
  it('crée un personnage de 18 ans et journalise la création', async () => {
    const id = await create(player, { first: '  Léa  ' });
    const [character] = (await mine(player)).rows;
    expect(character).toMatchObject({ id, first_name: 'Léa', age: 18 });
    expect(character!.days).toBeCloseTo(3, 3);
    const log = await db.query(
      `select 1 from private.audit_log
       where account_id = $1 and action = 'character.created' and details ->> 'character_id' = $2`,
      [player, id],
    );
    expect(log.rows).toHaveLength(1);
  });

  it('fait vieillir d’un an tous les 3 jours réels', async () => {
    await create(player);
    await db.exec(
      "update public.world_clock_periods set starts_at = starts_at - interval '4 days'",
    );
    try {
      const [character] = (await mine(player)).rows;
      expect(character!.age).toBe(19);
      expect(character!.days).toBeCloseTo(2, 2);
    } finally {
      await db.exec(
        "update public.world_clock_periods set starts_at = starts_at + interval '4 days'",
      );
    }
  });

  it('limite chaque compte à 3 personnages', async () => {
    for (let i = 0; i < 3; i++) await create(player);
    await expect(create(player)).rejects.toThrow('character_limit_reached');
    expect((await mine(player)).rows).toHaveLength(3);
  });

  it('refuse un nom déjà pris, même avec d’autres accents ou séparateurs', async () => {
    await create(player, { first: 'Zoé', last: 'Le Gall' });
    const other = await signUp(db);
    await expect(create(other, { first: 'ZOE', last: 'Le-Gall' })).rejects.toThrow('name_taken');
    const parties = await db.query<{ n: number }>(
      `select count(*)::int as n from public.parties p
       where not exists (select 1 from public.characters c where c.id = p.id)`,
    );
    expect(parties.rows[0]!.n).toBe(0);
  });

  it.each([
    ['A', false],
    ['Al', true],
    ['Jean-Pierre', true],
    ['D’Arc', true],
    ['Noël Œdipe', true],
    ['  Marie   Claire  ', true],
    ['Léa3', false],
    ['<b>Léa</b>', false],
    ['Léa_', false],
    ['-Léa', false],
    ['Léa--Rose', false],
    ['Léa\nRose', false],
    ['Аnna', false], // « А » cyrillique
    ['a'.repeat(24), true],
    ['a'.repeat(25), false],
  ])('le client et le serveur jugent pareil le nom %j', async (name, valid) => {
    expect(isValidName(name)).toBe(valid);
    const attempt = create(player, { first: name });
    if (valid) {
      await attempt;
      expect((await mine(player)).rows[0]!.first_name).toBe(cleanName(name));
    } else {
      await expect(attempt).rejects.toThrow('invalid_name');
    }
  });

  it.each(['Admin', 'Modérateur', 'Le Support', 'Micropolia'])(
    'refuse le nom réservé %s',
    async (name) => {
      await expect(create(player, { first: name })).rejects.toThrow('reserved_name');
    },
  );

  it.each([
    ['sexe inconnu', { avatar: { ...DEFAULT_AVATAR, body: 'other' } }, 'invalid_avatar'],
    ['sexe absent', { avatar: { ...DEFAULT_AVATAR, body: undefined } }, 'invalid_avatar'],
    ['avatar absent', { avatar: null }, 'invalid_avatar'],
    ['avatar en liste', { avatar: [] }, 'invalid_avatar'],
    ['couche manquante', { avatar: { ...DEFAULT_AVATAR, hair: undefined } }, 'invalid_avatar'],
    ['clé en trop', { avatar: { ...DEFAULT_AVATAR, wings: 'gold' } }, 'invalid_avatar'],
    ['valeur inconnue', { avatar: { ...DEFAULT_AVATAR, hair: 'crown' } }, 'invalid_avatar'],
    ['mauvais type', { avatar: { ...DEFAULT_AVATAR, hair: ['bob'] } }, 'invalid_avatar'],
  ])('refuse : %s', async (_label, input, error) => {
    await expect(create(player, input)).rejects.toThrow(error);
  });

  it('accepte chaque choix proposé par l’éditeur', async () => {
    const { rows } = await db.query<{ layer: string; option_key: string }>(
      'select layer, option_key from private.avatar_options order by 1, 2',
    );
    const expected = AVATAR_LAYERS.flatMap((layer) =>
      AVATAR_OPTIONS[layer].map((option_key) => ({ layer: layer as string, option_key })),
    );
    const sort = (list: typeof rows) => list.map((r) => `${r.layer}:${r.option_key}`).sort();
    expect(sort(rows)).toEqual(sort(expected));
  });
});

describe('droits sur les personnages', () => {
  it('ne montre à un joueur que ses personnages', async () => {
    await create(player);
    const other = await signUp(db);
    expect((await mine(other)).rows).toEqual([]);
    const direct = await as(db, 'authenticated', other, async (tx) =>
      tx.query('select * from public.characters'),
    );
    expect(direct.rows).toEqual([]);
  });

  it.each([
    "update public.characters set first_name = 'Pirate'",
    'delete from public.characters',
    "insert into public.parties (kind) values ('character')",
    'update public.world_clock_periods set real_days_per_year = 1',
    'select * from private.avatar_options',
  ])('refuse au joueur : %s', async (sql) => {
    await expect(as(db, 'authenticated', player, async (tx) => tx.query(sql))).rejects.toThrow(
      'permission denied',
    );
  });

  it('refuse tout au visiteur', async () => {
    for (const sql of [
      'select * from public.my_characters()',
      "select public.create_character('Léa', 'Anon', '{}')",
      'select * from public.characters',
    ]) {
      await expect(as(db, 'anon', null, async (tx) => tx.query(sql))).rejects.toThrow(
        'permission denied',
      );
    }
  });

  it('refuse un utilisateur sans compte', async () => {
    await expect(create('00000000-0000-4000-8000-000000000000')).rejects.toThrow(
      'account_required',
    );
  });

  it('pseudonymise le personnage quand le compte est supprimé', async () => {
    const id = await create(player, { first: 'Rose', last: 'Effacée' });
    await db.query('delete from auth.users where id = $1', [player]);
    const { rows } = await db.query(
      `select account_id, status, first_name, last_name, avatar
       from public.characters where id = $1`,
      [id],
    );
    expect(rows).toEqual([
      {
        account_id: null,
        status: 'retired',
        first_name: 'Ancien',
        last_name: 'Micropolitain',
        avatar: {},
      },
    ]);
    // Le nom redevient disponible.
    await create(await signUp(db), { first: 'Rose', last: 'Effacée' });
  });
});
