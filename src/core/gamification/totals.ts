import type { GameEvent } from '../models';
import { dayKey } from './dayKey';
import { levelFromXp } from './level';

/** XP d'un événement, une valeur invalide ou négative compte pour 0 (on ne perd jamais d'XP). */
function safeEventXp(event: GameEvent): number {
  return Number.isFinite(event.xp) && event.xp > 0 ? event.xp : 0;
}

/**
 * Somme de l'XP d'une liste d'événements.
 * Sur tout le journal : l'XP totale (elle fait foi à l'import).
 * Sur les événements d'une seule validation : le total à afficher (ex. « +125 XP »).
 */
export function xpTotalFromEvents(events: readonly GameEvent[]): number {
  return events.reduce((sum, e) => sum + safeEventXp(e), 0);
}

/** Compteur du jour : nombre de quêtes terminées pendant le jour de référence de `now`. */
export function questsDoneToday(events: readonly GameEvent[], now: Date): number {
  const today = dayKey(now);
  return events.filter((e) => e.type === 'quest_done' && e.dayKey === today).length;
}

/**
 * Niveau atteint si une validation a fait franchir au moins un niveau, sinon null.
 * Sert à l'animation de la barre et à la bulle « Niveau N atteint ! ».
 */
export function levelUp(xpBefore: number, xpAfter: number): number | null {
  const before = levelFromXp(xpBefore);
  const after = levelFromXp(xpAfter);
  return after > before ? after : null;
}
