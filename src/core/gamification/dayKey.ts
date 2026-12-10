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

function formatDate(d: Date): string {
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
