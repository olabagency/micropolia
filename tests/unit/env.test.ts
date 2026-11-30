import { describe, expect, it } from 'vitest';
import { isSecretKey, readSupabaseEnv } from '../../src/lib/env';

const legacyKey = (role: string) => `e30.${btoa(JSON.stringify({ role }))}.signature`;

describe('configuration Supabase', () => {
  it('reconnaît les clés secrètes, ancien et nouveau formats', () => {
    expect(isSecretKey(' sb_secret_exemple')).toBe(true);
    expect(isSecretKey(legacyKey('service_role'))).toBe(true);
    expect(isSecretKey(legacyKey('anon'))).toBe(false);
    expect(isSecretKey('sb_publishable_exemple')).toBe(false);
    expect(isSecretKey('https://exemple.supabase.co')).toBe(false);
  });

  it('accepte une configuration publique complète et refuse les autres', () => {
    const url = 'https://exemple.supabase.co';
    const read = (VITE_SUPABASE_URL?: string, VITE_SUPABASE_PUBLISHABLE_KEY?: string) =>
      readSupabaseEnv({ VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY });
    expect(read(url, 'sb_publishable_x')).toEqual({ url, publishableKey: 'sb_publishable_x' });
    expect(read()).toBeNull();
    expect(read('http://exemple.test', 'sb_publishable_x')).toBeNull();
    expect(read(url, 'sb_secret_x')).toBeNull();
  });
});
