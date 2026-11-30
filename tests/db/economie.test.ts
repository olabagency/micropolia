import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';
import { ITEM_KEYS, JOB_KEYS, type EconomyState } from '../../src/features/economy/state';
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
  const name = `Eco${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
  character = await call<string>('create_character', ['Noa', name, JSON.stringify(DEFAULT_AVATAR)]);
});

async function call<T = unknown>(name: string, args: unknown[], userId = player): Promise<T> {
  return as(db, 'authenticated', userId, async (tx) => {
    const marks = args.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await tx.query<{ result: T }>(
      `select public.${name}(${marks}) as result`,
      args,
    );
    return rows[0]!.result;
  });
}

const state = async () => (await call<EconomyState>('economy_state', [character]))!;
const balance = async () => (await state()).balance_cents;
const owned = async (key: string) => (await state()).items.find((i) => i.key === key)!.owned;
const setNeed = (key: string, value: number) =>
  db.query(
    `update public.character_needs set value = $1, updated_at = now()
     where character_id = $2 and need_key = $3`,
    [value, character, key],
  );
const needValue = async (key: string) => {
  const { needs } = (await call<{ needs: { key: string; value: number }[] }>('character_state', [
    character,
  ]))!;
  return needs.find((n) => n.key === key)!.value;
};
/** Un second citoyen, sur un autre compte. */
async function neighbour() {
  const userId = await signUp(db);
  const name = `Voisin${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`;
  const id = await call<string>(
    'create_character',
    ['Sam', name, JSON.stringify(DEFAULT_AVATAR)],
    userId,
  );
  return { userId, id };
}
const open = (who: { userId: string; id: string }, value = true) =>
  call('set_service_open', [who.id, value], who.userId);
const balanceOf = async (who: { userId: string; id: string }) =>
  (await call<EconomyState>('economy_state', [who.id], who.userId)).balance_cents;
const services = async (userId = player, id = character) =>
  as(db, 'authenticated', userId, async (tx) =>
    tx.query<{ provider_id: string; job_key: string }>(
      'select * from public.available_services($1)',
      [id],
    ),
  );
/** Paie les salaires comme si l'on était `days` jours plus tard. */
const payAfter = (days: number) =>
  db.query<{ n: number }>(
    'select private.pay_daily_salaries(now() + make_interval(days => $1)) as n',
    [days],
  );

describe('argent', () => {
  it('remet 50 € au nouveau personnage, créés par le compte d’émission', async () => {
    expect(await balance()).toBe(5000);
    const initial = await state();
    expect(initial.jobs.map((j) => j.key)).toEqual([...JOB_KEYS]);
    expect(initial.items.map((i) => i.key)).toEqual([...ITEM_KEYS]);
    expect(initial.work).toBeNull();
  });

  it('refuse une écriture déséquilibrée', async () => {
    await expect(
      db.exec(`
        begin;
        insert into public.ledger_transactions (kind) values ('salary');
        insert into public.ledger_entries
        select currval(pg_get_serial_sequence('public.ledger_transactions', 'id')), id, 100
        from public.ledger_accounts where kind = 'sink';
        commit;`),
    ).rejects.toThrow('unbalanced_transaction');
    await db.exec('rollback').catch(() => {});
  });

  it('garde la somme de tous les comptes à zéro', async () => {
    await call('take_job', [character, 'clerk']);
    await payAfter(1);
    await call('buy_item', [character, 'bread', 400]);
    const { rows } = await db.query<{ total: number }>(
      'select sum(amount_cents)::int as total from public.ledger_entries',
    );
    expect(rows[0]!.total).toBe(0);
  });
});

describe('salaire de minuit', () => {
  it('paie chaque minuit une seule fois, jamais le jour de l’embauche', async () => {
    await call('take_job', [character, 'clerk']);
    await payAfter(0);
    expect(await balance()).toBe(5000);
    await payAfter(1);
    await payAfter(1);
    expect(await balance()).toBe(7000);
    await payAfter(3);
    expect(await balance()).toBe(11000);
  });

  it('limite le rattrapage à 7 jours et ignore les sans-emploi', async () => {
    const idle = await neighbour();
    await call('take_job', [character, 'gardener']);
    await payAfter(30);
    expect(await balance()).toBe(5000 + 7 * 1800);
    expect(await balanceOf(idle)).toBe(5000);
  });

  it('suit minuit à Paris, heure d’été comme d’hiver', async () => {
    await call('take_job', [character, 'clerk']);
    for (const [paid, before, after] of [
      ['2031-01-14', '2031-01-14T22:59:00Z', '2031-01-14T23:00:00Z'],
      ['2031-07-14', '2031-07-14T21:59:00Z', '2031-07-14T22:00:00Z'],
    ]) {
      await db.query(
        'update public.character_work set salary_paid_through = $1 where character_id = $2',
        [paid, character],
      );
      const start = await balance();
      await db.query('select private.pay_daily_salaries($1)', [before]);
      expect(await balance()).toBe(start);
      await db.query('select private.pay_daily_salaries($1)', [after]);
      expect(await balance()).toBe(start + 2000);
    }
  });

  it('limite les changements de métier à un par 24 heures', async () => {
    await call('take_job', [character, 'clerk']);
    await call('take_job', [character, 'clerk']);
    await expect(call('take_job', [character, 'courier'])).rejects.toThrow('job_change_too_soon');
    await db.query("update public.character_work set changed_at = now() - interval '25 hours'");
    await call('take_job', [character, 'courier']);
    expect((await state()).work!.job).toBe('courier');
    await expect(call('take_job', [character, 'maire'])).rejects.toThrow('unknown_job');
  });
});

describe('services entre citoyens', () => {
  beforeEach(async () => {
    await db.exec('update public.character_work set available_until = null');
  });

  /** Un vendeur dont le service est ouvert. */
  async function seller(job = 'clerk') {
    const who = await neighbour();
    await call('take_job', [who.id, job], who.userId);
    await open(who);
    return who;
  }
  type Who = Awaited<ReturnType<typeof neighbour>>;
  const ask = (to: Who, job = 'clerk', price = 500) =>
    call('request_service', [character, to.id, job, price]);
  const incoming = async (who: Who, userId = who.userId) =>
    (
      await as(db, 'authenticated', userId, async (tx) =>
        tx.query<{ id: number }>('select * from public.incoming_requests($1)', [who.id]),
      )
    ).rows;
  const sent = async () =>
    (
      await as(db, 'authenticated', player, async (tx) =>
        tx.query<{ status: string }>('select * from public.my_service_requests($1)', [character]),
      )
    ).rows;
  const answer = (who: Who, id: number, accept: boolean) =>
    call('answer_service_request', [who.id, id, accept], who.userId);

  it('attend la réponse avant de déplacer l’argent', async () => {
    const who = await seller('courier');
    await setNeed('satiety', 10);
    await ask(who, 'courier', 800);
    expect(await balance()).toBe(5000);
    expect(await needValue('satiety')).toBe(10);
    const [request] = await incoming(who);
    expect(request).toMatchObject({ job_key: 'courier' });
    await expect(ask(who, 'courier', 800)).rejects.toThrow('request_already_pending');

    await answer(who, request!.id, true);
    expect(await balance()).toBe(4200);
    expect(await balanceOf(who)).toBe(5800);
    expect(await needValue('satiety')).toBe(70);
    expect(await incoming(who)).toEqual([]);
    expect(await sent()).toMatchObject([{ status: 'accepted' }]);
    await expect(answer(who, request!.id, true)).rejects.toThrow('request_closed');
    await expect(ask(who, 'courier', 800)).rejects.toThrow('service_cooling_down');
  });

  it('ne fait rien payer pour un refus, une annulation ou une demande expirée', async () => {
    const who = await seller();
    await setNeed('satiety', 10);
    await ask(who);
    await answer(who, (await incoming(who))[0]!.id, false);
    await ask(who);
    const second = (await incoming(who))[0]!.id;
    await call('cancel_service_request', [character, second]);
    await expect(answer(who, second, true)).rejects.toThrow('request_closed');
    await ask(who);
    const third = (await incoming(who))[0]!.id;
    await db.query('update public.service_requests set expires_at = now() where id = $1', [third]);
    await expect(answer(who, third, true)).rejects.toThrow('request_closed');
    await ask(who);
    expect((await sent()).map((r) => r.status)).toEqual([
      'pending',
      'expired',
      'cancelled',
      'refused',
    ]);
    expect(await balance()).toBe(5000);
  });

  it('refuse d’accepter un vendeur épuisé ou un client sans argent', async () => {
    const who = await seller();
    await setNeed('satiety', 10);
    await ask(who);
    const id = (await incoming(who))[0]!.id;
    const sellerEnergy = (value: number) =>
      db.query(
        `update public.character_needs set value = $1, updated_at = now()
         where character_id = $2 and need_key = 'energy'`,
        [value, who.id],
      );
    await sellerEnergy(5);
    await expect(answer(who, id, true)).rejects.toThrow('need_too_low');
    await sellerEnergy(80);
    for (let i = 0; i < 4; i++) await call('buy_item', [character, 'novel', 1200]);
    await expect(answer(who, id, true)).rejects.toThrow('client_cannot_pay');
    expect(await incoming(who)).toHaveLength(1);
    expect(await balanceOf(who)).toBe(5000);
  });

  it('refuse un service fermé, un faux prix, un faux métier ou une demande inutile', async () => {
    const who = await seller();
    await expect(ask(who, 'clerk', 1)).rejects.toThrow('price_changed');
    await expect(ask(who, 'courier', 800)).rejects.toThrow('service_unavailable');
    await setNeed('satiety', 100);
    await setNeed('energy', 100);
    await expect(ask(who)).rejects.toThrow('nothing_to_gain');
    await open(who, false);
    await expect(ask(who)).rejects.toThrow('service_unavailable');
  });

  it('interdit de se vendre à soi-même ou entre ses propres personnages', async () => {
    const second = await call<string>('create_character', [
      'Deux',
      `Meme${[...String(++counter)].map((d) => 'abcdefghij'[Number(d)]).join('')}`,
      JSON.stringify(DEFAULT_AVATAR),
    ]);
    await call('take_job', [second, 'clerk']);
    await call('set_service_open', [second, true]);
    expect((await services()).rows).toEqual([]);
    for (const provider of [second, character]) {
      await expect(call('request_service', [character, provider, 'clerk', 500])).rejects.toThrow(
        'service_unavailable',
      );
    }
  });

  it('réserve la réponse au vendeur et la demande au client', async () => {
    const who = await seller();
    await setNeed('satiety', 10);
    const thief = await neighbour();
    await expect(
      call('request_service', [character, who.id, 'clerk', 500], thief.userId),
    ).rejects.toThrow('character_not_found');
    await ask(who);
    const id = (await incoming(who))[0]!.id;
    expect(await incoming(who, thief.userId)).toEqual([]);
    for (const userId of [player, thief.userId]) {
      await expect(call('answer_service_request', [who.id, id, true], userId)).rejects.toThrow(
        'character_not_found',
      );
    }
    await expect(call('cancel_service_request', [thief.id, id], thief.userId)).rejects.toThrow(
      'request_closed',
    );
  });
});

describe('boutique', () => {
  it('vend, puis l’objet se consomme', async () => {
    await call('buy_item', [character, 'meal', 900]);
    expect(await balance()).toBe(4100);
    expect(await owned('meal')).toBe(1);
    await setNeed('satiety', 20);
    await call('use_item', [character, 'meal']);
    expect(await needValue('satiety')).toBe(75);
    expect(await owned('meal')).toBe(0);
    await expect(call('use_item', [character, 'meal'])).rejects.toThrow('item_not_owned');
  });

  it('ne consomme pas un objet inutile', async () => {
    await call('buy_item', [character, 'coffee', 300]);
    await setNeed('energy', 100);
    await expect(call('use_item', [character, 'coffee'])).rejects.toThrow('nothing_to_gain');
    expect(await owned('coffee')).toBe(1);
  });

  it('refuse un prix inventé, un objet inconnu, un sac plein et un solde insuffisant', async () => {
    await expect(call('buy_item', [character, 'meal', 1])).rejects.toThrow('price_changed');
    await expect(call('buy_item', [character, 'meal', null])).rejects.toThrow('price_changed');
    await expect(call('buy_item', [character, 'yacht', 1])).rejects.toThrow('unknown_item');
    for (let i = 0; i < 4; i++) await call('buy_item', [character, 'novel', 1200]);
    await expect(call('buy_item', [character, 'novel', 1200])).rejects.toThrow('not_enough_money');
    expect(await balance()).toBe(200);
    expect(await owned('novel')).toBe(4);
    await db.query('update public.inventories set quantity = 5 where character_id = $1', [
      character,
    ]);
    await expect(call('buy_item', [character, 'novel', 1200])).rejects.toThrow('bag_full');
  });

  it('remplace le repas gratuit', async () => {
    await expect(call('perform_action', [character, 'snack'])).rejects.toThrow('unknown_action');
  });
});

describe('droits sur l’économie', () => {
  it('protège l’argent et le sac des autres', async () => {
    const other = await signUp(db);
    expect(await call('economy_state', [character], other)).toBeNull();
    for (const [name, args] of [
      ['take_job', [character, 'clerk']],
      ['set_service_open', [character, true]],
      ['buy_item', [character, 'bread', 400]],
      ['use_item', [character, 'bread']],
    ] as const) {
      await expect(call(name, [...args], other)).rejects.toThrow('character_not_found');
    }
    const seen = await as(db, 'authenticated', other, async (tx) =>
      tx.query('select * from public.ledger_entries'),
    );
    expect(seen.rows).toEqual([]);
  });

  it.each([
    "insert into public.ledger_transactions (kind) values ('salary')",
    'update public.ledger_entries set amount_cents = 100000000',
    'update public.inventories set quantity = 99',
    'update public.items set price_cents = 1',
    'update public.jobs set daily_salary_cents = 100000000',
    'select private.pay_daily_salaries()',
    'delete from public.service_sales',
    'update public.service_requests set price_cents = 1',
    'delete from public.character_work',
    "select private.transfer('salary', gen_random_uuid(), gen_random_uuid(), 100)",
  ])('refuse au joueur : %s', async (sql) => {
    await expect(as(db, 'authenticated', player, async (tx) => tx.query(sql))).rejects.toThrow(
      'permission denied',
    );
  });
});
