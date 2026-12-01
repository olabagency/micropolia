/** Lien d'invitation Discord. Vide : le bouton n'est pas affiché. À renseigner dans .env.local (VITE_DISCORD_URL). */
const raw = (import.meta.env.VITE_DISCORD_URL as string | undefined)?.trim() ?? '';
export const DISCORD_URL = /^https:\/\/(discord\.gg|discord\.com)\//.test(raw) ? raw : '';
