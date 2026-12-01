import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { isSecretKey } from './src/lib/env.ts';

export default defineConfig(({ mode }) => {
  // Les variables VITE_* sont visibles dans le navigateur : on bloque les clés secrètes.
  for (const [name, value] of Object.entries(loadEnv(mode, import.meta.dirname, 'VITE_'))) {
    if (isSecretKey(value)) {
      throw new Error(`${name} contient une clé secrète Supabase. Utilise la clé publique.`);
    }
  }
  return {
    plugins: [react(), tailwindcss()],
    // « @/ » désigne src/ : les composants shadcn et 21st.dev s'importent ainsi.
    resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
    // PGlite (mode local) charge lui-même ses fichiers WebAssembly.
    optimizeDeps: { exclude: ['@electric-sql/pglite'] },
    // Port fixe : il fait partie des adresses de retour autorisées par Supabase Auth.
    server: { port: 5173, strictPort: true },
    test: { include: ['tests/**/*.test.ts'] },
  };
});
