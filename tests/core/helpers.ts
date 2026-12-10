import type { EventContext, RandomEventContext } from '../../src/core/gamification';

/** Fabrique d'identifiants prévisible : id-1, id-2, … */
export function sequentialIds(prefix = 'id'): () => string {
  let n = 0;
  return () => `${prefix}-${++n}`;
}

/** Générateur « aléatoire » qui renvoie toujours la même valeur. */
export const fixedRng = (value: number) => () => value;

/** Valeur de hasard qui déclenche un coup critique (< 1/8). */
export const CRIT = fixedRng(0);
/** Valeur de hasard qui ne déclenche pas de coup critique. */
export const NO_CRIT = fixedRng(0.5);

/** Date en heure locale (les tests tournent à l'heure de Paris). */
export const local = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m - 1, d, h, min);

export function ctx(now: Date, newId = sequentialIds()): EventContext {
  return { now, newId };
}

export function rctx(now: Date, rng: () => number, newId = sequentialIds()): RandomEventContext {
  return { now, rng, newId };
}
