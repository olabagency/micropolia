/** L'année de la cité est fixe : seuls les personnages vieillissent. */
export const CITY_YEAR = 2150;

const day = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Jour et heure réels, dans l'année de la cité. */
export function formatCityDate(date: Date): string {
  return `${day.format(date)} ${CITY_YEAR} · ${time.format(date)}`;
}
