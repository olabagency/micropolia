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
const freshName = () =>
  `Prof${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;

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
  await db.exec(
    'delete from public.profile_comments; delete from public.comment_reports; delete from public.hidden_characters; delete from public.player_blocks',
  );
  alice = await citizen();
  bob = await citizen();
  mod = await citizen();
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
});

const draft = (who: Who, bio: string, banner = 'harbor', mood: string | null = 'happy') =>
  query(who.userId, 'select public.save_profile_draft($1, $2, $3, $4)', [
    who.id,
    banner,
    mood,
    bio,
  ]);
const publish = (who: Who) => query(who.userId, 'select public.publish_profile($1)', [who.id]);
const view = (viewer: Who, target: Who) =>
  query<{ bio: string | null; published: boolean; comments_open: boolean; age: number }>(
    viewer.userId,
    'select bio, published, comments_open, age from public.public_profile($1)',
    [target.id],
  );
const comment = (author: Who, target: Who, body = 'Bravo pour ta réussite') =>
  query(author.userId, 'select public.post_comment($1, $2, $3)', [author.id, target.id, body]);
const visible = async (viewer: Who, target: Who) =>
  (
    await query<{ id: number; body: string; status: string }>(
      viewer.userId,
      'select id, body, status from public.profile_comments_for($1)',
      [target.id],
    )
  ).map((row) => row.status);
const firstCommentId = async () =>
  Number((await db.query<{ id: string }>('select id from public.profile_comments')).rows[0]!.id);
async function openProfile(who: Who) {
  await draft(who, 'Je construis ma fortune.');
  await publish(who);
}

describe('profil : brouillon et publication', () => {
  it('garde le brouillon privé tant que le profil n’est pas publié', async () => {
    await draft(alice, 'Brouillon secret');
    const seen = await view(bob, alice);
    expect(seen[0]).toMatchObject({ published: false, bio: null, comments_open: false });
    expect(seen[0]!.age).toBe(18);
  });

  it('montre seulement la version publiée, pas les modifications suivantes', async () => {
    await draft(alice, 'Version publiée');
    await publish(alice);
    await draft(alice, 'Nouveau brouillon');
    expect((await view(bob, alice))[0]).toMatchObject({ published: true, bio: 'Version publiée' });
    const mine = await query<{ draft_bio: string; bio: string }>(
      alice.userId,
      'select draft_bio, bio from public.my_profile($1)',
      [alice.id],
    );
    expect(mine[0]).toEqual({ draft_bio: 'Nouveau brouillon', bio: 'Version publiée' });
  });

  it('filtre les mots interdits, les liens et les textes trop longs', async () => {
    await expect(draft(alice, 'Quel connard')).rejects.toThrow('text_not_allowed');
    await expect(draft(alice, 'Va sur www.exemple.fr')).rejects.toThrow('text_not_allowed');
    await expect(draft(alice, 'https://exemple.fr')).rejects.toThrow('text_not_allowed');
    await expect(draft(alice, 'a'.repeat(501))).rejects.toThrow('text_too_long');
    await expect(draft(alice, 'ok', 'inconnue')).rejects.toThrow('invalid_choice');
  });

  it('refuse d’écrire le profil d’un autre', async () => {
    await expect(
      query(bob.userId, 'select public.save_profile_draft($1, $2, $3, $4)', [
        alice.id,
        'dawn',
        null,
        'Intrus',
      ]),
    ).rejects.toThrow('character_not_found');
    await expect(
      query(bob.userId, 'select public.publish_profile($1)', [alice.id]),
    ).rejects.toThrow('character_not_found');
  });

  it('ne laisse lire aucune table directement', async () => {
    await openProfile(alice);
    for (const table of ['character_profiles', 'profile_comments', 'comment_reports']) {
      await expect(query(bob.userId, `select * from public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      query(bob.userId, "update public.character_profiles set bio = 'x'"),
    ).rejects.toThrow(/permission denied/);
  });

  it('cache le profil d’un personnage masqué ou bloqué', async () => {
    await openProfile(alice);
    await query(bob.userId, 'select public.block_player($1)', [alice.id]);
    expect(await view(bob, alice)).toHaveLength(0);
    await query(bob.userId, 'select public.unblock_player($1)', [alice.id]);
    expect(await view(bob, alice)).toHaveLength(1);
    await query(mod.userId, "select public.moderate_character($1, 'hide')", [alice.id]);
    expect(await view(bob, alice)).toHaveLength(0);
    expect(await view(alice, alice)).toHaveLength(1);
  });
});

describe('commentaires de profil', () => {
  it('reste en attente, invisible des autres, jusqu’à l’accord du propriétaire', async () => {
    await openProfile(alice);
    await comment(bob, alice);
    expect(await visible(alice, alice)).toEqual(['pending']);
    expect(await visible(bob, alice)).toEqual(['pending']);
    expect(await visible(mod, alice)).toEqual([]);
    const id = await firstCommentId();
    await query(alice.userId, "select public.decide_comment($1, $2, 'approve')", [alice.id, id]);
    expect(await visible(mod, alice)).toEqual(['approved']);
  });

  it('cache un commentaire refusé', async () => {
    await openProfile(alice);
    await comment(bob, alice);
    await query(alice.userId, "select public.decide_comment($1, $2, 'reject')", [
      alice.id,
      await firstCommentId(),
    ]);
    expect(await visible(alice, alice)).toEqual([]);
    expect(await visible(bob, alice)).toEqual([]);
  });

  it('permet au propriétaire de supprimer et à l’auteur de retirer le sien', async () => {
    await openProfile(alice);
    await comment(bob, alice);
    await expect(
      query(mod.userId, 'select public.delete_comment($1, $2)', [mod.id, await firstCommentId()]),
    ).rejects.toThrow('comment_not_found');
    await query(bob.userId, 'select public.delete_comment($1, $2)', [
      bob.id,
      await firstCommentId(),
    ]);
    await comment(bob, alice);
    await query(alice.userId, "select public.decide_comment($1, $2, 'delete')", [
      alice.id,
      await firstCommentId(),
    ]);
    expect(await visible(alice, alice)).toEqual([]);
  });

  it('refuse les décisions d’un autre joueur', async () => {
    await openProfile(alice);
    await comment(bob, alice);
    await expect(
      query(bob.userId, "select public.decide_comment($1, $2, 'approve')", [
        bob.id,
        await firstCommentId(),
      ]),
    ).rejects.toThrow('comment_not_found');
    await expect(
      query(bob.userId, "select public.decide_comment($1, $2, 'approve')", [
        alice.id,
        await firstCommentId(),
      ]),
    ).rejects.toThrow('character_not_found');
  });

  it('refuse commentaire sans profil publié, profil fermé, son propre profil', async () => {
    await expect(comment(bob, alice)).rejects.toThrow('comments_closed');
    await openProfile(alice);
    await expect(comment(alice, alice)).rejects.toThrow('own_profile');
    await query(alice.userId, 'select public.set_comments_open($1, false)', [alice.id]);
    await expect(comment(bob, alice)).rejects.toThrow('comments_closed');
    await query(alice.userId, 'select public.set_comments_open($1, true)', [alice.id]);
    await comment(bob, alice);
  });

  it('refuse un joueur bloqué et filtre le texte', async () => {
    await openProfile(alice);
    await expect(comment(bob, alice, 'sale putain')).rejects.toThrow('text_not_allowed');
    await expect(comment(bob, alice, '   ')).rejects.toThrow('text_empty');
    await expect(comment(bob, alice, 'x'.repeat(301))).rejects.toThrow('text_too_long');
    await query(alice.userId, 'select public.block_player($1)', [bob.id]);
    await expect(comment(bob, alice)).rejects.toThrow('player_not_found');
  });

  it('limite le rythme d’envoi', async () => {
    await openProfile(alice);
    await openProfile(mod);
    for (let i = 0; i < 3; i++) await comment(bob, alice, `Message ${'abc'[i]}`);
    await expect(comment(bob, alice)).rejects.toThrow('too_many_pending');
    await comment(bob, mod);
    await comment(bob, mod);
    await expect(comment(bob, mod)).rejects.toThrow('too_many_comments');
  });

  it('fait disparaître les commentaires d’un auteur bloqué', async () => {
    await openProfile(alice);
    await comment(bob, alice);
    await query(alice.userId, 'select public.block_player($1)', [bob.id]);
    expect(await visible(alice, alice)).toEqual([]);
  });
});

describe('signalement et modération des commentaires', () => {
  async function approved() {
    await openProfile(alice);
    await comment(bob, alice);
    await query(alice.userId, "select public.decide_comment($1, $2, 'approve')", [
      alice.id,
      await firstCommentId(),
    ]);
  }
  const report = (who: Who, reason = 'behaviour') =>
    firstCommentId().then((id) =>
      query(who.userId, 'select public.report_comment($1, $2)', [id, reason]),
    );
  const queue = () =>
    query<{ reports: number; hidden: boolean }>(
      mod.userId,
      'select reports::int, hidden from public.comment_moderation_queue()',
    );
  const moderate = (action: string) =>
    firstCommentId().then((id) =>
      query(mod.userId, 'select public.moderate_comment($1, $2)', [id, action]),
    );

  it('signale un commentaire, une seule fois par joueur', async () => {
    await approved();
    await report(mod);
    await expect(report(mod)).rejects.toThrow('already_reported');
    await expect(report(bob)).rejects.toThrow('comment_not_found');
    expect(await queue()).toEqual([{ reports: 1, hidden: false }]);
  });

  it('masque, rétablit et journalise', async () => {
    await approved();
    await report(alice);
    await moderate('hide');
    expect(await visible(alice, alice)).toEqual([]);
    expect(await queue()).toEqual([{ reports: 0, hidden: true }]);
    await moderate('restore');
    expect(await visible(alice, alice)).toEqual(['approved']);
    const log = await db.query<{ action: string }>(
      'select action from private.moderation_actions where comment_id is not null order by id',
    );
    expect(log.rows.map((r) => r.action)).toEqual(['hide', 'restore']);
  });

  it('réserve la file aux modérateurs', async () => {
    await approved();
    await expect(
      query(alice.userId, 'select * from public.comment_moderation_queue()'),
    ).rejects.toThrow('moderator_required');
    await expect(
      firstCommentId().then((id) =>
        query(alice.userId, "select public.moderate_comment($1, 'hide')", [id]),
      ),
    ).rejects.toThrow('moderator_required');
  });

  it('accepte le signalement d’un profil avec le motif « profile »', async () => {
    await openProfile(alice);
    await query(bob.userId, "select public.report_player($1, 'profile')", [alice.id]);
    const rows = await query<{ reasons: string[] }>(
      mod.userId,
      'select reasons from public.moderation_queue()',
    );
    expect(rows[0]!.reasons).toEqual(['profile']);
  });
});
