export type SupabaseEnv = { url: string; publishableKey: string };

/** Reconnaît les clés Supabase qui ne doivent jamais arriver dans le navigateur. */
export function isSecretKey(value: string): boolean {
  const key = value.trim();
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return (JSON.parse(json) as { role?: unknown }).role === 'service_role';
  } catch {
    return false;
  }
}

/** Renvoie la configuration, ou null si elle est absente, incomplète ou dangereuse. */
export function readSupabaseEnv(env: Record<string, unknown>): SupabaseEnv | null {
  const url = env.VITE_SUPABASE_URL;
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (typeof url !== 'string' || typeof publishableKey !== 'string') return null;
  if (!URL.canParse(url) || new URL(url).protocol !== 'https:') return null;
  if (!publishableKey.trim() || isSecretKey(publishableKey)) return null;
  return { url, publishableKey };
}
