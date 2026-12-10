/** XP nécessaire pour passer un niveau. */
export const XP_PER_LEVEL = 1000;

/** Ramène une valeur d'XP invalide (négative, non entière, non numérique) à une valeur sûre. */
function safeXp(xpTotal: number): number {
  if (!Number.isFinite(xpTotal) || xpTotal < 0) return 0;
  return Math.floor(xpTotal);
}

/** Niveau atteint, calculé depuis l'XP totale. On commence au niveau 0. */
export function levelFromXp(xpTotal: number): number {
  return Math.floor(safeXp(xpTotal) / XP_PER_LEVEL);
}

/** XP gagnée dans le niveau en cours (de 0 à 999), pour la barre de l'en-tête. */
export function xpInLevel(xpTotal: number): number {
  return safeXp(xpTotal) % XP_PER_LEVEL;
}
