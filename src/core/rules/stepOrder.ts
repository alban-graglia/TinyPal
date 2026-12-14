/**
 * Ordre des micro-étapes dans l'éditeur (glisser pour réordonner).
 * Règle validée : les étapes déjà faites restent fixes, en haut ; seules les étapes à faire changent de place.
 * Ainsi l'étape affichée à l'accueil (la première pas encore faite) et « Étape 3 sur 5 » restent justes.
 */

/** Ce qu'il faut savoir d'une étape pour la ranger : faite ou non. */
export interface OrderableStep {
  done: boolean;
}

/** Met les étapes faites en haut, en gardant l'ordre de chaque groupe. */
export function doneStepsFirst<T extends OrderableStep>(steps: readonly T[]): T[] {
  return [...steps.filter((s) => s.done), ...steps.filter((s) => !s.done)];
}

/** Première place qu'une étape à faire peut occuper (juste après les étapes faites). */
export function firstMovableIndex(steps: readonly OrderableStep[]): number {
  const index = steps.findIndex((s) => !s.done);
  return index === -1 ? steps.length : index;
}

/**
 * Déplace l'étape de la place `from` vers la place `to` (les autres se décalent).
 * - Une étape faite ne bouge pas.
 * - Une étape à faire ne remonte jamais au-dessus des étapes faites : `to` est ramené dans la zone permise.
 * Renvoie une nouvelle liste (la liste donnée n'est pas modifiée).
 */
export function moveStep<T extends OrderableStep>(steps: readonly T[], from: number, to: number): T[] {
  const list = [...steps];
  const moved = list[from];
  if (moved === undefined || moved.done) return list;
  const target = Math.min(Math.max(Math.trunc(to), firstMovableIndex(steps)), list.length - 1);
  if (target === from) return list;
  list.splice(from, 1);
  list.splice(target, 0, moved);
  return list;
}
