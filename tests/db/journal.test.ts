import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
const freshName = () => `Jou${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

async function citizen(): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

type Entry = {
  id: string;
  type: string;
  category: string;
  data: Record<string, unknown>;
  other_id: string | null;
  other_name: string | null;
};
const journal = (who: Who, args: { before?: string; limit?: number; category?: string } = {}) =>
  query<Entry>(
    who.userId,
    'select id, type, category, data, other_id, other_name from public.my_journal($1, $2, $3, $4)',
    [who.id, args.before ?? null, args.limit ?? 30, args.category ?? null],
  );
const types = async (who: Who) => (await journal(who)).map((e) => e.type).reverse();
const note = (who: Who, body: string) =>
  query(who.userId, 'select public.add_journal_note($1, $2)', [who.id, body]);
const item = async () =>
  (
    await db.query<{ key: string; price_cents: string }>(
      'select key, price_cents from public.items where on_sale order by sort_order limit 1',
    )
  ).rows[0]!;

beforeEach(async () => {
  alice = await citizen();
  bob = await citizen();
  mod = await citizen();
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
});

describe('écriture par le serveur', () => {
  it('ouvre le journal à l’arrivée du personnage', async () => {
    expect(await types(alice)).toEqual(['born']);
  });

  it('note le métier, et seulement quand il change', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    // Les objectifs n'entrent au journal qu'à leur validation (signal de présence).
    expect(await types(alice)).toEqual(['born', 'job_taken']);
    await db.query("update public.character_work set job_key = 'clerk' where character_id = $1", [
      alice.id,
    ]);
    await db.query("update public.character_work set job_key = 'courier' where character_id = $1", [
      alice.id,
    ]);
    const jobs = (await journal(alice)).filter((e) => e.type === 'job_taken');
    expect(jobs.map((e) => e.data.job)).toEqual(['courier', 'clerk']);
  });

  it('note salaires, achats, loyers et déménagements avec leurs montants', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    await db.query("select private.pay_daily_salaries(now() + interval '2 days')");
    await query(alice.userId, "select public.move_in($1, 'dorm', 500)", [alice.id]);
    const thing = await item();
    await query(alice.userId, 'select public.buy_item($1, $2, $3)', [
      alice.id,
      thing.key,
      Number(thing.price_cents),
    ]);
    await query(alice.userId, 'select public.move_out($1)', [alice.id]);
    const entries = await journal(alice);
    const by = (type: string) => entries.filter((e) => e.type === type);
    expect(by('salary')[0]!.data.amount).toBeGreaterThan(0);
    expect(by('purchase')[0]!.data.amount).toBe(Number(thing.price_cents));
    expect(by('rent')[0]!.data.amount).toBe(500);
    expect(by('moved_in')[0]!.data.housing).toBe('dorm');
    expect(by('moved_out')[0]!.data.housing).toBe('dorm');
    expect(by('salary').every((e) => e.category === 'money')).toBe(true);
  });

  it('note les objectifs et le passage de rang', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    await query(alice.userId, "select public.move_in($1, 'dorm', 500)", [alice.id]);
    await query(alice.userId, 'select public.touch_presence($1)', [alice.id]);
    const entries = await journal(alice);
    expect(
      entries
        .filter((e) => e.type === 'objective')
        .map((e) => e.data.objective)
        .sort(),
    ).toEqual(['housing', 'job']);
    const up = entries.filter((e) => e.type === 'level_up');
    expect(up.map((e) => e.data.level)).toEqual(['resident']);
  });

  it('note les services des deux côtés, avec le nom de l’autre joueur', async () => {
    await db.query(
      "insert into public.service_sales (job_key, provider_id, buyer_id, price_cents) values ('clerk', $1, $2, 500)",
      [alice.id, bob.id],
    );
    const sold = (await journal(alice)).find((e) => e.type === 'service_sold')!;
    const bought = (await journal(bob)).find((e) => e.type === 'service_bought')!;
    expect(sold).toMatchObject({ other_id: bob.id, data: { job: 'clerk', amount: 500 } });
    expect(sold.other_name).toMatch(/^Noa /);
    expect(bought.other_id).toBe(alice.id);
  });

  it('n’affiche plus le nom d’un joueur bloqué ou masqué', async () => {
    await db.query(
      "insert into public.service_sales (job_key, provider_id, buyer_id, price_cents) values ('clerk', $1, $2, 500)",
      [alice.id, bob.id],
    );
    await query(alice.userId, 'select public.block_player($1)', [bob.id]);
    const sold = (await journal(alice)).find((e) => e.type === 'service_sold')!;
    expect(sold.other_id).toBe(bob.id);
    expect(sold.other_name).toBeNull();
  });

  it('note la publication du profil une seule fois, et les commentaires', async () => {
    const publish = async (who: Who) => {
      await query(who.userId, "select public.save_profile_draft($1, 'dawn', null, 'Salut')", [
        who.id,
      ]);
      await query(who.userId, 'select public.publish_profile($1)', [who.id]);
    };
    await publish(bob);
    await publish(bob);
    expect((await types(bob)).filter((t) => t === 'profile_published')).toHaveLength(1);
    await query(alice.userId, 'select public.post_comment($1, $2, $3)', [
      alice.id,
      bob.id,
      'Bravo',
    ]);
    const received = (await journal(bob)).find((e) => e.type === 'comment_received')!;
    expect(received.other_id).toBe(alice.id);
    const comment = (await db.query<{ id: string }>('select id from public.profile_comments'))
      .rows[0]!;
    await query(bob.userId, "select public.decide_comment($1, $2, 'approve')", [
      bob.id,
      comment.id,
    ]);
    const approved = (await journal(alice)).find((e) => e.type === 'comment_approved')!;
    expect(approved.other_id).toBe(bob.id);
  });
});

describe('notes personnelles', () => {
  it('ajoute et supprime une note, rien d’autre', async () => {
    await note(alice, '  Ma première note.\n\nDeuxième paragraphe.  ');
    const mine = (await journal(alice)).find((e) => e.type === 'note')!;
    expect(mine.data.body).toBe('Ma première note.\n\nDeuxième paragraphe.');
    await expect(
      query(alice.userId, 'select public.delete_journal_note($1, $2)', [
        alice.id,
        (await journal(alice)).find((e) => e.type === 'born')!.id,
      ]),
    ).rejects.toThrow('entry_not_found');
    await query(alice.userId, 'select public.delete_journal_note($1, $2)', [alice.id, mine.id]);
    expect((await types(alice)).includes('note')).toBe(false);
  });

  it('refuse un texte vide, trop long, avec caractères de contrôle, et limite le rythme', async () => {
    await expect(note(alice, '   ')).rejects.toThrow('text_empty');
    await expect(note(alice, 'a'.repeat(501))).rejects.toThrow('text_too_long');
    await expect(note(alice, 'a\u0007b')).rejects.toThrow('text_not_allowed');
    for (let i = 0; i < 20; i++) await note(alice, `Note ${i}`);
    await expect(note(alice, 'Une de trop')).rejects.toThrow('too_many_notes');
  });

  it('garde les notes privées : un mot que la cité filtre reste possible', async () => {
    await note(alice, 'Quel connard ce client');
    expect((await types(alice)).includes('note')).toBe(true);
  });
});

describe('lecture', () => {
  it('pagine du plus récent au plus ancien et filtre par catégorie', async () => {
    for (let i = 0; i < 5; i++) await note(alice, `Note ${i}`);
    const first = await journal(alice, { limit: 3 });
    expect(first.map((e) => e.data.body)).toEqual(['Note 4', 'Note 3', 'Note 2']);
    const next = await journal(alice, { limit: 3, before: first[2]!.id });
    expect(next.map((e) => e.type)).toEqual(['note', 'note', 'born']);
    expect((await journal(alice, { category: 'notes' })).length).toBe(5);
    expect((await journal(alice, { category: 'life' })).map((e) => e.type)).toEqual(['born']);
    expect((await journal(alice, { limit: 1000 })).length).toBeLessThanOrEqual(50);
  });

  it('résume le journal', async () => {
    await note(alice, 'Salut');
    const rows = await query<{ s: Record<string, unknown> }>(
      alice.userId,
      'select public.journal_summary($1) as s',
      [alice.id],
    );
    expect(rows[0]!.s).toMatchObject({ total: 2, life: 1, notes: 1, money: 0, social: 0 });
  });
});

describe('confidentialité', () => {
  it('ne montre jamais le journal d’un autre joueur, pas même à un modérateur', async () => {
    await note(alice, 'Secret');
    for (const viewer of [bob, mod]) {
      expect(await query(viewer.userId, 'select * from public.my_journal($1)', [alice.id])).toEqual(
        [],
      );
      const summary = await query<{ s: { total: number } }>(
        viewer.userId,
        'select public.journal_summary($1) as s',
        [alice.id],
      );
      expect(summary[0]!.s.total).toBe(0);
    }
    await expect(
      query(bob.userId, 'select public.add_journal_note($1, $2)', [alice.id, 'Intrus']),
    ).rejects.toThrow('character_not_found');
    await expect(
      query(bob.userId, 'select public.delete_journal_note($1, $2)', [alice.id, 1]),
    ).rejects.toThrow('character_not_found');
  });

  it('ferme les tables et les fonctions aux visiteurs et aux écritures directes', async () => {
    for (const table of ['journal_entries', 'journal_event_types']) {
      await expect(query(alice.userId, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      query(
        alice.userId,
        "insert into public.journal_entries (character_id, type) values ($1, 'born')",
        [alice.id],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, 'anon', null, (tx) => tx.query('select * from public.my_journal($1)', [alice.id])),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('reprise de l’historique', () => {
  it('reconstruit un journal à partir des données existantes, dans l’ordre du temps', async () => {
    await query(alice.userId, "select public.take_job($1, 'clerk')", [alice.id]);
    await db.query("select private.pay_daily_salaries(now() + interval '2 days')");
    await db.query(
      "insert into public.service_sales (job_key, provider_id, buyer_id, price_cents) values ('clerk', $1, $2, 500)",
      [alice.id, bob.id],
    );
    // Seul le métier actuel est connu : les changements passés ne sont pas reconstructibles.
    const resumed = `type in ('born', 'objective', 'salary', 'purchase', 'rent',
      'service_sold', 'service_bought', 'profile_published')`;
    const before = await db.query<{ n: string }>(
      `select count(*) as n from public.journal_entries where ${resumed}`,
    );
    const sql = readFileSync(
      resolve(import.meta.dirname, '../../supabase/migrations/20261201170000_journal.sql'),
      'utf8',
    );
    const block = sql.slice(
      sql.indexOf(
        'insert into public.journal_entries (character_id, type, data, other_id, occurred_at)\nselect',
      ),
      sql.indexOf('-- 4. Lecture et notes'),
    );
    expect(block).toContain('order by occurred_at');
    await db.exec('delete from public.journal_entries');
    await db.exec(block);
    const after = await db.query<{ n: string }>(
      `select count(*) as n from public.journal_entries where ${resumed}`,
    );
    // Mêmes entrées reprises ; le rang, les baux, les commentaires et les notes ne le sont pas.
    expect(Number(after.rows[0]!.n)).toBe(Number(before.rows[0]!.n));
    const jobs = await db.query<{ n: string; works: string }>(
      `select (select count(*) from public.journal_entries where type = 'job_taken') as n,
              (select count(*) from public.character_work) as works`,
    );
    expect(jobs.rows[0]!.n).toBe(jobs.rows[0]!.works);
    const mine = await types(alice);
    expect(mine).toEqual(expect.arrayContaining(['born', 'job_taken', 'salary', 'service_sold']));
    const ids = (
      await db.query<{ id: string; occurred_at: string }>(
        'select id, occurred_at from public.journal_entries order by id',
      )
    ).rows;
    const times = ids.map((r) => Date.parse(r.occurred_at));
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });
});
