import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createLocalClient, type LocalClient } from '../../src/local/client';
import { createDatabase } from '../db/harness';
import { DEFAULT_AVATAR } from '../../src/features/character/avatar';

const memory = () => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
};
const storage = memory();
let client: LocalClient;

beforeAll(async () => {
  const database = await createDatabase();
  client = createLocalClient({ storage, open: async () => database });
}, 60_000);

afterAll(async () => {
  await (await client.local.database()).close();
});

describe('mode local', () => {
  const signUp = (email: string, adult = true) =>
    client.auth.signUp({ email, options: { data: { adult_attested: adult } } });

  it('applique la porte 18+ et n’enregistre pas de mot de passe', async () => {
    const refused = await signUp('mineur@example.test', false);
    expect(refused.error).not.toBeNull();
    expect(storage.values.size).toBe(0);
    const unknown = await client.auth.signInWithPassword({ email: 'inconnu@example.test' });
    expect(unknown.error?.code).toBe('local_unknown_account');
    expect(storage.values.size).toBe(0);
  });

  it('suit tout le parcours avec les règles de la base', async () => {
    const listener = vi.fn();
    client.auth.onAuthStateChange(listener);
    const { data } = await signUp('Alice@example.test');
    expect(listener).toHaveBeenCalledWith('SIGNED_IN', expect.anything());

    const account = await client
      .from('accounts')
      .select('id')
      .eq('id', data.user!.id)
      .maybeSingle();
    expect(account.data).toEqual({ id: data.user!.id });

    const created = await client.rpc('create_character', {
      p_first_name: 'Alice',
      p_last_name: 'Locale',
      p_avatar: DEFAULT_AVATAR,
    });
    expect(created.error).toBeNull();
    const list = await client.rpc('my_characters');
    expect(list.data).toMatchObject([{ first_name: 'Alice', age: 18, avatar: DEFAULT_AVATAR }]);

    await (
      await client.local.database()
    ).exec("update public.world_clock_periods set starts_at = starts_at - interval '3 days'");
    expect((await client.rpc('my_characters')).data).toMatchObject([{ age: 19 }]);

    // Un autre compte ne voit rien ; un visiteur n'a aucun droit.
    await signUp('bob@example.test');
    expect((await client.rpc('my_characters')).data).toEqual([]);
    await client.auth.signOut();
    expect((await client.rpc('my_characters')).error?.message).toContain('permission denied');
  });

  it('verse le salaire du minuit passé', async () => {
    await client.auth.signUp({
      email: 'salarie@example.test',
      options: { data: { adult_attested: true } },
    });
    const { data } = await client.rpc('create_character', {
      p_first_name: 'Sacha',
      p_last_name: 'Locale',
      p_avatar: DEFAULT_AVATAR,
    });
    await client.rpc('take_job', { p_character_id: data, p_job_key: 'clerk' });
    const database = await client.local.database();
    await database.exec(
      'update public.character_work set salary_paid_through = salary_paid_through - 1',
    );
    await database.query('select private.pay_daily_salaries()');
    const state = await client.rpc('economy_state', { p_character_id: data });
    expect(state.data).toMatchObject({ balance_cents: 7000 });
  });

  it('refuse un nom de colonne fabriqué', async () => {
    const read = await client
      .from('accounts')
      .select('id; drop table x')
      .eq('id', '1')
      .maybeSingle();
    expect(read.error?.message).toContain('Identifiant refusé');
  });
});
