/** Heure locale (sur la montre) à laquelle une nouvelle journée commence. */
export const DAY_START_HOUR = 4;

/**
 * Jour de référence AAAA-MM-JJ d'un instant, selon l'heure locale.
 * Avant 4 h du matin (heure affichée sur la montre), l'instant compte pour la veille.
 *
 * On compare l'heure de la montre plutôt que de retirer 4 heures « réelles » :
 * le jour du passage à l'heure d'été, la nuit ne dure que 23 heures, et
 * retirer 4 heures ferait compter 4 h 30 pour la veille.
 */
export function dayKey(at: Date): string {
  const shift = at.getHours() < DAY_START_HOUR ? 1 : 0;
  // new Date(année, mois, jour) gère seul les débuts de mois et d'année (le 0 mars devient le 28 ou 29 février).
  const day = new Date(at.getFullYear(), at.getMonth(), at.getDate() - shift);
  return formatDate(day);
}

/**
 * Nombre de jours de référence entre deux instants (0 = même jour, 1 = la veille…).
 * Suit la règle des 4 h : une idée notée à 2 h du matin compte pour la veille.
 */
export function daysAgo(at: Date, now: Date): number {
  const toUtcDay = (key: string) => {
    const [y, m, d] = key.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtcDay(dayKey(now)) - toUtcDay(dayKey(at))) / 86_400_000);
}

function formatDate(d: Date): string {
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
