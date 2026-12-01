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
const freshName = () => `Ric${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
async function citizen(): Promise<Who> {
  const userId = await signUp(db);
  const rows = await query<{ id: string }>(
    userId,
    'select public.create_character($1, $2, $3::jsonb) as id',
    ['Noa', freshName(), JSON.stringify(DEFAULT_AVATAR)],
  );
  return { userId, id: rows[0]!.id };
}

/** Un fichier WebP minimal : la signature suffit au serveur, qui ne décode pas l'image. */
const webp = (extra = 40) =>
  Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x20, 0, 0, 0]),
    Buffer.from('WEBPVP8 '),
    Buffer.alloc(extra, 7),
  ]).toString('base64');

type Doc = Record<string, unknown>;
const text = (t: string, marks?: { type: string }[]) => ({
  type: 'text',
  text: t,
  ...(marks ? { marks } : {}),
});
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });
const para = (...content: Doc[]): Doc => ({ type: 'paragraph', content });
const image = (id: string): Doc => ({ type: 'image', attrs: { imageId: id } });

const save = (who: Who, d: Doc | null, banner = 'dawn') =>
  query(who.userId, 'select public.save_profile($1, $2, null, $3::jsonb)', [
    who.id,
    banner,
    d === null ? null : JSON.stringify(d),
  ]);
const publish = (who: Who) => query(who.userId, 'select public.publish_profile($1)', [who.id]);
const upload = async (who: Who, data = webp()) =>
  (
    await query<{ id: string }>(who.userId, 'select public.upload_profile_image($1, $2) as id', [
      who.id,
      data,
    ])
  )[0]!.id;
const imageData = async (who: Who, id: string) =>
  (
    await query<{ d: string | null }>(who.userId, 'select public.profile_image_data($1) as d', [id])
  )[0]?.d ?? null;

beforeEach(async () => {
  alice = await citizen();
  bob = await citizen();
  mod = await citizen();
  await db.query("insert into public.account_roles (account_id, role) values ($1, 'moderator')", [
    mod.userId,
  ]);
});

describe('validation du document', () => {
  it('accepte un document mis en forme : titres, listes, citation, alignement, marques', async () => {
    await save(
      alice,
      doc(
        {
          type: 'heading',
          attrs: { level: 2, textAlign: 'center' },
          content: [text('Mon histoire')],
        },
        para(
          text('Du texte ', [{ type: 'bold' }]),
          text('en italique', [{ type: 'italic' }, { type: 'underline' }]),
        ),
        { type: 'bulletList', content: [{ type: 'listItem', content: [para(text('un'))] }] },
        {
          type: 'orderedList',
          attrs: { start: 1, type: null },
          content: [{ type: 'listItem', content: [para(text('deux'))] }],
        },
        { type: 'blockquote', content: [para(text('Une citation'))] },
        { type: 'horizontalRule' },
        {
          type: 'paragraph',
          attrs: { textAlign: 'right' },
          content: [text('fin'), { type: 'hardBreak' }, text('!')],
        },
      ),
    );
    const mine = await query<{ draft_doc: Doc; draft_bio: string }>(
      alice.userId,
      'select draft_doc, draft_bio from public.my_profile_doc($1)',
      [alice.id],
    );
    expect(mine[0]!.draft_doc.type).toBe('doc');
    expect(mine[0]!.draft_bio).toContain('Mon histoire');
  });

  it('refuse les nœuds, marques, attributs et clés inconnus', async () => {
    const bad: Doc[] = [
      doc({ type: 'codeBlock', content: [text('x')] }),
      doc(
        para({
          type: 'text',
          text: 'lien',
          marks: [{ type: 'link', attrs: { href: 'https://exemple.fr' } }],
        }),
      ),
      doc({ type: 'paragraph', attrs: { onclick: 'x' }, content: [text('a')] }),
      doc({ type: 'heading', attrs: { level: 1 }, content: [text('a')] }),
      doc({ type: 'paragraph', content: [text('a')], style: 'color:red' }),
      doc({ type: 'image', attrs: { imageId: 'https://x.fr/a.png' } }),
      doc({ type: 'image', attrs: { imageId: '00000000-0000-0000-0000-000000000000', src: 'x' } }),
      doc(para({ type: 'text', text: 'a', marks: [{ type: 'bold', attrs: { x: 1 } }] })),
      { type: 'paragraph', content: [] },
      { type: 'doc', content: 'pas une liste' },
    ];
    for (const d of bad)
      await expect(save(alice, d)).rejects.toThrow(/invalid_doc|invalid_image|image_not_found/);
  });

  it('refuse les liens, les mots interdits et un texte trop long', async () => {
    await expect(save(alice, doc(para(text('va sur https://exemple.fr'))))).rejects.toThrow(
      'text_not_allowed',
    );
    await expect(save(alice, doc(para(text('quel connard'))))).rejects.toThrow('text_not_allowed');
    await expect(save(alice, doc(para(text('a'.repeat(5001)))))).rejects.toThrow('text_too_long');
  });

  it('borne la profondeur et la taille', async () => {
    let deep: Doc = para(text('x'));
    for (let i = 0; i < 10; i++) deep = { type: 'blockquote', content: [deep] };
    await expect(save(alice, doc(deep))).rejects.toThrow('doc_too_large');
    const many = Array.from({ length: 1600 }, () => para());
    await expect(save(alice, doc(...many))).rejects.toThrow('doc_too_large');
  });

  it('accepte un document vide et refuse une bannière inconnue', async () => {
    await save(alice, doc(para()));
    await expect(save(alice, doc(para()), 'inconnue')).rejects.toThrow('invalid_choice');
  });

  it('réserve l’écriture à son propriétaire', async () => {
    await expect(
      query(bob.userId, 'select public.save_profile($1, $2, null, $3::jsonb)', [
        alice.id,
        'dawn',
        JSON.stringify(doc(para())),
      ]),
    ).rejects.toThrow('character_not_found');
  });
});

describe('images', () => {
  it('envoie une image WebP et la rend à son propriétaire tout de suite', async () => {
    const id = await upload(alice);
    expect(await imageData(alice, id)).toBe(webp());
    const mine = await query<{ id: string; status: string }>(
      alice.userId,
      'select id, status from public.my_profile_images($1)',
      [alice.id],
    );
    expect(mine).toEqual([{ id, status: 'pending' }].map((r) => expect.objectContaining(r)));
  });

  it('refuse un autre format, une image trop lourde, du texte quelconque', async () => {
    await expect(
      upload(alice, Buffer.from('<svg onload=alert(1)>............').toString('base64')),
    ).rejects.toThrow('invalid_image');
    await expect(
      upload(
        alice,
        Buffer.concat([
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]),
          Buffer.alloc(40),
        ]).toString('base64'),
      ),
    ).rejects.toThrow('invalid_image');
    await expect(upload(alice, 'pas du base64 !!!!!!!!!!!!!!!!')).rejects.toThrow('invalid_image');
    await expect(upload(alice, webp(430_000))).rejects.toThrow('image_too_large');
  });

  it('limite le rythme et le nombre total', async () => {
    for (let i = 0; i < 10; i++) await upload(alice, webp(40 + i));
    await expect(upload(alice)).rejects.toThrow('too_many_uploads');
    await db.query("update public.profile_images set created_at = now() - interval '2 hours'");
    for (let i = 0; i < 10; i++) await upload(alice, webp(60 + i));
    await db.query("update public.profile_images set created_at = now() - interval '2 hours'");
    await expect(upload(alice)).rejects.toThrow('too_many_images');
  });

  it('n’accepte dans un document que ses propres images non refusées, six au plus', async () => {
    const mine = await upload(alice);
    const theirs = await upload(bob);
    await save(alice, doc(para(text('Photo')), image(mine)));
    await expect(save(alice, doc(image(theirs)))).rejects.toThrow('image_not_found');
    await db.query("update public.profile_images set status = 'rejected' where id = $1", [mine]);
    await expect(save(alice, doc(image(mine)))).rejects.toThrow('image_not_found');
    const ids: string[] = [];
    for (let i = 0; i < 7; i++) ids.push(await upload(bob, webp(50 + i)));
    await expect(save(bob, doc(...ids.map(image)))).rejects.toThrow('too_many_images');
    await save(bob, doc(...ids.slice(0, 6).map(image)));
  });

  it('cache une image en attente aux autres, la montre après accord d’un modérateur', async () => {
    const id = await upload(alice);
    await save(alice, doc(image(id)));
    await publish(alice);
    expect(await imageData(bob, id)).toBeNull();
    expect(await imageData(mod, id)).toBe(webp());
    const queue = await query<{ image_id: string }>(
      mod.userId,
      'select image_id from public.image_moderation_queue()',
    );
    expect(queue.map((r) => r.image_id)).toEqual([id]);
    await query(mod.userId, "select public.moderate_image($1, 'approve')", [id]);
    expect(await imageData(bob, id)).toBe(webp());
    expect((await query(mod.userId, 'select * from public.image_moderation_queue()')).length).toBe(
      0,
    );
  });

  it('refuse une image : elle reste cachée, le propriétaire est prévenu dans son journal', async () => {
    const id = await upload(alice);
    await save(alice, doc(image(id)));
    await publish(alice);
    await query(mod.userId, "select public.moderate_image($1, 'reject')", [id]);
    expect(await imageData(bob, id)).toBeNull();
    expect(await imageData(alice, id)).toBe(webp());
    await expect(publish(alice)).rejects.toThrow('image_not_found');
    const log = await query<{ type: string }>(
      alice.userId,
      "select type from public.my_journal($1) where type like 'image_%'",
      [alice.id],
    );
    expect(log.map((e) => e.type)).toEqual(['image_rejected']);
    const logged = await db.query<{ action: string }>(
      'select action from private.moderation_actions where image_id = $1',
      [id],
    );
    expect(logged.rows.map((r) => r.action)).toEqual(['reject']);
  });

  it('cache l’image d’un joueur bloqué ou masqué', async () => {
    const id = await upload(alice);
    await save(alice, doc(image(id)));
    await publish(alice);
    await query(mod.userId, "select public.moderate_image($1, 'approve')", [id]);
    await query(bob.userId, 'select public.block_player($1)', [alice.id]);
    expect(await imageData(bob, id)).toBeNull();
    await query(bob.userId, 'select public.unblock_player($1)', [alice.id]);
    await query(mod.userId, "select public.moderate_character($1, 'hide')", [alice.id]);
    expect(await imageData(bob, id)).toBeNull();
  });

  it('réserve la modération aux modérateurs, et pas pour ses propres images', async () => {
    const id = await upload(alice);
    await expect(
      query(alice.userId, "select public.moderate_image($1, 'approve')", [id]),
    ).rejects.toThrow('moderator_required');
    await expect(
      query(alice.userId, 'select * from public.image_moderation_queue()'),
    ).rejects.toThrow('moderator_required');
    const own = await upload(mod);
    await expect(
      query(mod.userId, "select public.moderate_image($1, 'approve')", [own]),
    ).rejects.toThrow('own_image');
    await expect(
      query(mod.userId, "select public.moderate_image($1, 'nope')", [id]),
    ).rejects.toThrow('invalid_action');
  });

  it('supprime les images abandonnées au prochain enregistrement', async () => {
    const used = await upload(alice, webp(41));
    const orphan = await upload(alice, webp(42));
    await save(alice, doc(image(used), image(orphan)));
    await db.query("update public.profile_images set created_at = now() - interval '1 hour'");
    await save(alice, doc(image(used)));
    const left = await db.query<{ id: string }>(
      'select id from public.profile_images where owner_id = $1',
      [alice.id],
    );
    expect(left.rows.map((r) => r.id)).toEqual([used]);
  });

  it('ne laisse rien lire en direct', async () => {
    await expect(query(alice.userId, 'select * from public.profile_images')).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      query(
        alice.userId,
        "insert into public.profile_images (owner_id, data, size_bytes) values ($1, 'AAAA', 3)",
        [alice.id],
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, 'anon', null, (tx) =>
        tx.query('select public.profile_image_data($1)', ['00000000-0000-0000-0000-000000000000']),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('publication et lecture publique', () => {
  it('ne montre que le document publié, jamais le brouillon', async () => {
    await save(alice, doc(para(text('Première version'))));
    const pub = (who: Who) =>
      query<{ d: Doc | null }>(who.userId, 'select public.public_profile_doc($1) as d', [alice.id]);
    expect((await pub(bob))[0]!.d).toBeNull();
    await publish(alice);
    expect(JSON.stringify((await pub(bob))[0]!.d)).toContain('Première version');
    await save(alice, doc(para(text('Brouillon secret'))));
    expect(JSON.stringify((await pub(bob))[0]!.d)).not.toContain('secret');
    await publish(alice);
    expect(JSON.stringify((await pub(bob))[0]!.d)).toContain('Brouillon secret');
  });

  it('cache le profil d’un joueur bloqué', async () => {
    await save(alice, doc(para(text('Salut'))));
    await publish(alice);
    await query(bob.userId, 'select public.block_player($1)', [alice.id]);
    expect(
      (
        await query<{ d: Doc | null }>(bob.userId, 'select public.public_profile_doc($1) as d', [
          alice.id,
        ])
      )[0]!.d,
    ).toBeNull();
  });

  it('garde le texte brut du brouillon pour les anciennes lectures', async () => {
    await save(alice, doc(para(text('Bonjour tout le monde'))));
    await publish(alice);
    const pub = await query<{ bio: string }>(
      bob.userId,
      'select bio from public.public_profile($1)',
      [alice.id],
    );
    expect(pub[0]!.bio).toContain('Bonjour tout le monde');
  });
});

describe('gestes reçus et envoyés', () => {
  it('donne les totaux par type, pour soi seulement', async () => {
    await db.query(
      "insert into public.interactions (sender_id, receiver_id, type) values ($1, $2, 'hug'), ($1, $2, 'kiss'), ($2, $1, 'hug')",
      [alice.id, bob.id],
    );
    const rows = await query<{ type: string; received: string; sent: string }>(
      alice.userId,
      'select type, received, sent from public.my_interaction_totals($1)',
      [alice.id],
    );
    const by = Object.fromEntries(rows.map((r) => [r.type, [Number(r.received), Number(r.sent)]]));
    expect(by.hug).toEqual([1, 1]);
    expect(by.kiss).toEqual([0, 1]);
    expect(
      await query(bob.userId, 'select * from public.my_interaction_totals($1)', [alice.id]),
    ).toEqual([]);
  });
});
