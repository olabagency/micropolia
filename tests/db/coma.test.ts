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
const freshName = () => `Com${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
async function citizen() {
  const userId = await signUp(db);
  const name = freshName();
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', name, JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id, name };
}
const enterComa = (id: string) => db.query('select private.enter_coma($1)', [id]);

describe('coma', () => {
  it('un personnage actif n’a pas de page de coma', async () => {
    const a = await citizen();
    await expect(query(a.userId, 'select public.coma_state($1)', [a.id])).rejects.toThrow(
      'character_not_found',
    );
  });

  it('le coma garde le personnage dans la liste, avec son statut, et bloque le jeu', async () => {
    const a = await citizen();
    await enterComa(a.id);
    const list = await query<{ status: string; coma_at: string | null }>(
      a.userId,
      'select status, coma_at from public.my_characters()',
    );
    expect(list).toHaveLength(1);
    expect(list[0]!.status).toBe('coma');
    expect(list[0]!.coma_at).not.toBeNull();
    await expect(query(a.userId, 'select public.touch_presence($1)', [a.id])).rejects.toThrow(
      'character_not_found',
    );
  });

  it('le résumé de vie vient du serveur', async () => {
    const a = await citizen();
    await enterComa(a.id);
    const rows = await query<{ s: Record<string, unknown> }>(
      a.userId,
      'select public.coma_state($1) as s',
      [a.id],
    );
    const s = rows[0]!.s;
    expect(s.first_name).toBe('Noa');
    expect(s.age).toBe(18);
    expect(typeof s.balance_cents).toBe('number');
    expect(s.options).toEqual([
      { key: 'ghost', price: 10, available: false },
      { key: 'leave', price: 2, available: false },
    ]);
  });

  it('personne d’autre ne lit ce résumé', async () => {
    const a = await citizen();
    const b = await citizen();
    await enterComa(a.id);
    await expect(query(b.userId, 'select public.coma_state($1)', [a.id])).rejects.toThrow(
      'character_not_found',
    );
  });

  it('un compte dans le coma ne crée pas un autre personnage', async () => {
    const a = await citizen();
    await enterComa(a.id);
    await expect(
      query(a.userId, 'select public.create_character($1, $2, $3::jsonb)', [
        'Lou',
        freshName(),
        JSON.stringify(DEFAULT_AVATAR),
      ]),
    ).rejects.toThrow('character_in_coma');
  });

  it('libérer l’âme demande le nom complet, puis retire le personnage pour de bon', async () => {
    const a = await citizen();
    await enterComa(a.id);
    await expect(
      query(a.userId, 'select public.release_soul($1, $2)', [a.id, 'Quelqu’un']),
    ).rejects.toThrow('confirmation_mismatch');
    await query(a.userId, 'select public.release_soul($1, $2)', [
      a.id,
      `NOA ${a.name.toUpperCase()}`,
    ]);
    expect(await query(a.userId, 'select * from public.my_characters()')).toHaveLength(0);
    // Le compte peut recommencer.
    await query(a.userId, 'select public.create_character($1, $2, $3::jsonb)', [
      'Lou',
      freshName(),
      JSON.stringify(DEFAULT_AVATAR),
    ]);
  });

  it('un client ne peut pas déclencher le coma', async () => {
    const a = await citizen();
    await expect(query(a.userId, 'select private.enter_coma($1)', [a.id])).rejects.toThrow();
  });

  it('un personnage actif ne peut pas libérer son âme', async () => {
    const a = await citizen();
    await expect(
      query(a.userId, 'select public.release_soul($1, $2)', [a.id, `Noa ${a.name}`]),
    ).rejects.toThrow('character_not_found');
  });
});
