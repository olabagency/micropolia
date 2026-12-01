/** L'année de la cité est fixe : seuls les personnages vieillissent. */
export const CITY_YEAR = 2150;

const day = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'long' });
const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Jour et heure réels, dans l'année de la cité. */
export function formatCityDate(date: Date): string {
  return `${day.format(date)} ${CITY_YEAR} · ${time.format(date)}`;
}

const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
const month = new Intl.DateTimeFormat('fr-FR', { month: 'long' });

/** Pièces de la date du jour pour la carte Agenda. */
export function cityDayParts(date: Date) {
  return {
    weekday: weekday.format(date),
    day: date.getDate(),
    month: month.format(date),
    year: CITY_YEAR,
  };
}

/** Date et heure d'une connexion, dans l'année de la cité. */
export function formatSeen(date: Date): string {
  const short = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit' });
  return `${short.format(date)}/${CITY_YEAR} ${time.format(date)}`;
}

const fullDay = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** « lundi 1 décembre 2150 » : jour réel, année de la cité. */
export function formatCityDay(date: Date): string {
  return `${fullDay.format(date)} ${CITY_YEAR}`;
}

export function formatTime(date: Date): string {
  return time.format(date);
}
