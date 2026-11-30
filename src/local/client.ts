/**
 * Faux client Supabase pour le mode local (`npm run dev:local`) : la base tourne
 * dans le navigateur avec les vraies migrations et la RLS. Aucune connexion à
 * Supabase. Les mots de passe sont ignorés et ne sont jamais enregistrés.
 * Ce module ne fait pas partie du build de production.
 */
import type { PGlite, Transaction } from '@electric-sql/pglite';
import { AuthApiError, type Session } from '@supabase/supabase-js';

export type LocalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Options = { storage: LocalStorage; open: () => Promise<PGlite> };
type User = { id: string; email: string };
type Listener = (event: 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT', s: Session | null) => void;

const SESSION_KEY = 'micropolia.local.session';
const IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

function identifier(name: string): string {
  if (!IDENTIFIER.test(name)) throw new Error(`Identifiant refusé : ${name}`);
  return name;
}

function toError(error: unknown) {
  const { message, code } = error as { message?: string; code?: string };
  return { message: message ?? 'unknown', code: code ?? '' };
}

export function createLocalClient({ storage, open }: Options) {
  let database: Promise<PGlite> | undefined;
  const db = () => (database ??= open());
  const listeners = new Set<Listener>();

  const currentUser = (): User | null => {
    try {
      return JSON.parse(storage.getItem(SESSION_KEY) ?? 'null') as User | null;
    } catch {
      return null;
    }
  };
  const session = (user: User | null) => (user ? ({ user } as unknown as Session) : null);

  function start(user: User) {
    storage.setItem(SESSION_KEY, JSON.stringify(user));
    listeners.forEach((listener) => listener('SIGNED_IN', session(user)));
    return { data: { user, session: session(user) }, error: null };
  }

  async function findUser(email: string): Promise<User | undefined> {
    const { rows } = await (
      await db()
    ).query<User>('select id, email from auth.users where email = $1', [email.toLowerCase()]);
    return rows[0];
  }

  /** Exécute une requête avec le rôle et l'identité qu'utiliserait l'API. */
  async function asUser<T>(run: (tx: Transaction) => Promise<T>): Promise<T> {
    const user = currentUser();
    return (await db()).transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user?.id ?? '']);
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
      return run(tx);
    }) as Promise<T>;
  }

  const auth = {
    onAuthStateChange(listener: Listener) {
      listeners.add(listener);
      queueMicrotask(async () => {
        // Une session d'une base effacée ne vaut plus rien.
        const user = currentUser();
        const known = user ? await findUser(user.email) : undefined;
        if (user && known?.id !== user.id) storage.removeItem(SESSION_KEY);
        listener('INITIAL_SESSION', session(currentUser()));
      });
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
    async signUp(input: { email: string; options?: { data?: Record<string, unknown> } }) {
      const existing = await findUser(input.email);
      if (existing) return start(existing);
      try {
        const { rows } = await (
          await db()
        ).query<User>(
          `insert into auth.users (email, raw_user_meta_data)
           values ($1, $2::jsonb) returning id, email`,
          [input.email.toLowerCase(), JSON.stringify(input.options?.data ?? {})],
        );
        return start(rows[0]!);
      } catch (error) {
        return {
          data: { user: null, session: null },
          error: new AuthApiError(toError(error).message, 400, 'unexpected_failure'),
        };
      }
    },
    async signInWithPassword(input: { email: string }) {
      const user = await findUser(input.email);
      if (user) return start(user);
      return {
        data: { user: null, session: null },
        error: new AuthApiError('Unknown local account', 400, 'local_unknown_account'),
      };
    },
    async signOut() {
      storage.removeItem(SESSION_KEY);
      listeners.forEach((listener) => listener('SIGNED_OUT', null));
      return { error: null };
    },
    async resend() {
      return { error: null };
    },
  };

  /** Seule forme de lecture utilisée par l'app : select, eq, maybeSingle. */
  function from(table: string) {
    return {
      select(columns: string) {
        return {
          eq(column: string, value: unknown) {
            return {
              async maybeSingle() {
                try {
                  const list = columns.split(',').map((c) => identifier(c.trim()));
                  const sql = `select ${list.join(', ')} from public.${identifier(table)}
                    where ${identifier(column)} = $1 limit 1`;
                  const { rows } = await asUser((tx) => tx.query(sql, [value]));
                  return { data: rows[0] ?? null, error: null };
                } catch (error) {
                  return { data: null, error: toError(error) };
                }
              },
            };
          },
        };
      },
    };
  }

  async function rpc(name: string, args: Record<string, unknown> = {}) {
    try {
      const names = Object.keys(args).map(identifier);
      const call = `public.${identifier(name)}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`;
      const values = Object.values(args).map((value) =>
        typeof value === 'object' && value !== null ? JSON.stringify(value) : value,
      );
      const found = await (
        await db()
      ).query<{ many: boolean }>(
        `select p.proretset as many from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = $1`,
        [name],
      );
      const many = found.rows[0]?.many ?? false;
      const sql = many ? `select * from ${call}` : `select ${call} as result`;
      const { rows } = await asUser((tx) => tx.query<Record<string, unknown>>(sql, values));
      // Comme l'API : les dates arrivent sous forme de texte.
      const data = JSON.parse(JSON.stringify(many ? rows : rows[0]?.result)) as unknown;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: toError(error) };
    }
  }

  return { auth, from, rpc, local: { database: db } };
}

export type LocalClient = ReturnType<typeof createLocalClient>;
