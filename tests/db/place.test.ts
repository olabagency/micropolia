import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR, withBody } from '../../src/features/character/avatar';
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
const freshName = () =>
  `Plac${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

async function citizen(body: 'male' | 'female'): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(withBody(DEFAULT_AVATAR, body))],
  );
  return { userId, id: rows[0]!.id };
}

beforeEach(async () => {
  await db.exec(
    'delete from public.character_presence; delete from public.hidden_characters; delete from public.player_blocks',
  );
  alice = await citizen('female');
  bob = await citizen('male');
  mod = await citizen('male');
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
  await query(bob.userId, "select public.take_job($1, 'clerk')", [bob.id]);
});

const here = (who: Who) => query(who.userId, 'select public.touch_presence($1)', [who.id]);
const online = async (viewer: Who) =>
  (
    await query<{ character_id: string; sex: string; job_key: string | null }>(
      viewer.userId,
      'select character_id, sex, job_key from public.online_players()',
    )
  ).map((row) => ({ id: row.character_id, sex: row.sex, job: row.job_key }));

describe('place publique', () => {
  it('liste les joueurs connectés avec leur sexe et leur métier', async () => {
    await here(alice);
    await here(bob);
    const list = await online(alice);
    expect(list).toContainEqual({ id: alice.id, sex: 'female', job: null });
    expect(list).toContainEqual({ id: bob.id, sex: 'male', job: 'clerk' });
    expect(list).toHaveLength(2);
  });

  it('garde en ligne jusqu’à une heure après le dernier signal', async () => {
    await here(alice);
    await here(bob);
    await db.query(
      "update public.character_presence set seen_at = now() - interval '59 minutes' where character_id = $1",
      [bob.id],
    );
    expect(await online(alice)).toHaveLength(2);
  });

  it('oublie ceux qui ne donnent plus signe de vie', async () => {
    await here(alice);
    await here(bob);
    await db.query(
      "update public.character_presence set seen_at = now() - interval '61 minutes' where character_id = $1",
      [bob.id],
    );
    expect((await online(alice)).map((row) => row.id)).toEqual([alice.id]);
  });

  it('cache les personnages bloqués et masqués', async () => {
    await here(alice);
    await here(bob);
    await query(alice.userId, 'select public.block_player($1)', [bob.id]);
    expect((await online(alice)).map((row) => row.id)).toEqual([alice.id]);
    expect((await online(bob)).map((row) => row.id)).toEqual([bob.id]);
    await query(alice.userId, 'select public.unblock_player($1)', [bob.id]);
    await query(mod.userId, "select public.moderate_character($1, 'hide')", [bob.id]);
    expect((await online(alice)).map((row) => row.id)).toEqual([alice.id]);
  });

  it('refuse d’écrire la présence d’un autre et ferme l’accès aux tables', async () => {
    await expect(query(bob.userId, 'select public.touch_presence($1)', [alice.id])).rejects.toThrow(
      'character_not_found',
    );
    await expect(query(bob.userId, 'select * from public.character_presence')).rejects.toThrow(
      /permission denied/,
    );
    await expect(query(bob.userId, 'select * from public.job_presentations')).rejects.toThrow(
      /permission denied/,
    );
  });
});

it('donne l’âge et l’heure de dernière connexion', async () => {
  await here(alice);
  const rows = await query<{ age: number; seen_at: string }>(
    alice.userId,
    'select age, seen_at from public.online_players()',
  );
  expect(rows[0]!.age).toBe(18);
  expect(Date.now() - new Date(rows[0]!.seen_at).getTime()).toBeLessThan(60_000);
});

describe('page métier', () => {
  const page = (viewer: Who, target: Who) =>
    query<{ job_key: string; presentation: string; price_cents: string; offering: boolean }>(
      viewer.userId,
      'select job_key, presentation, price_cents, offering from public.job_page($1)',
      [target.id],
    );
  const save = (who: Who, body: string) =>
    query(who.userId, 'select public.save_job_presentation($1, $2)', [who.id, body]);

  it('montre le métier, le prix et la présentation enregistrée', async () => {
    await save(bob, 'Je livre vite et bien.');
    const rows = await page(alice, bob);
    expect(rows[0]).toMatchObject({
      job_key: 'clerk',
      presentation: 'Je livre vite et bien.',
      offering: false,
    });
    expect(Number(rows[0]!.price_cents)).toBe(500);
  });

  it('indique si le service est proposé', async () => {
    await query(bob.userId, 'select public.set_service_open($1, true)', [bob.id]);
    expect((await page(alice, bob))[0]!.offering).toBe(true);
  });

  it('n’existe pas sans métier, ni pour un joueur bloqué', async () => {
    expect(await page(bob, alice)).toHaveLength(0);
    await query(alice.userId, 'select public.block_player($1)', [bob.id]);
    expect(await page(alice, bob)).toHaveLength(0);
  });

  it('filtre le texte et réserve l’édition au propriétaire avec un métier', async () => {
    await expect(save(bob, 'Quel connard')).rejects.toThrow('text_not_allowed');
    await expect(save(bob, 'Mon site www.exemple.fr')).rejects.toThrow('text_not_allowed');
    await expect(save(bob, 'a'.repeat(501))).rejects.toThrow('text_too_long');
    await expect(save(alice, 'Bonjour')).rejects.toThrow('no_job');
    await expect(
      query(alice.userId, 'select public.save_job_presentation($1, $2)', [bob.id, 'Intrus']),
    ).rejects.toThrow('character_not_found');
  });
});
