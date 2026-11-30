import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { localClient } from '../local/browser';
import type { Database } from './database.types';
import { readSupabaseEnv } from './env';

/** `npm run dev:local` : tout tourne dans le navigateur. Toujours faux dans le build. */
export const isLocalMode = import.meta.env.DEV && import.meta.env.MODE === 'demo';

function createAppClient(): SupabaseClient<Database> | null {
  // Le mode local ne lit jamais les réglages de production.
  if (isLocalMode) return localClient() as unknown as SupabaseClient<Database>;
  const env = readSupabaseEnv(import.meta.env);
  return env
    ? createClient<Database>(env.url, env.publishableKey, { auth: { flowType: 'pkce' } })
    : null;
}

/** null si .env.local n'est pas configuré : l'app affiche alors une aide. */
export const supabase = createAppClient();

export function requireSupabase() {
  if (!supabase) throw new Error('Supabase n’est pas configuré.');
  return supabase;
}
