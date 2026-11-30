import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { readSupabaseEnv } from './env';

const env = readSupabaseEnv(import.meta.env);

/** null si .env.local n'est pas configuré : l'app affiche alors une aide. */
export const supabase = env
  ? createClient<Database>(env.url, env.publishableKey, { auth: { flowType: 'pkce' } })
  : null;

export function requireSupabase() {
  if (!supabase) throw new Error('Supabase n’est pas configuré.');
  return supabase;
}
