/**
 * Ce que le cœur reçoit de l'extérieur, au lieu d'aller le chercher lui-même.
 * Ainsi les tests peuvent imposer l'heure, le hasard et les identifiants.
 */

/** Générateur aléatoire : renvoie un nombre entre 0 (inclus) et 1 (exclu), comme Math.random. */
export type Rng = () => number;

/** Fabrique d'identifiants uniques. */
export type IdFactory = () => string;

/** Contexte d'une validation : l'heure et la fabrique d'identifiants. */
export interface EventContext {
  now: Date;
  newId: IdFactory;
}

/** Contexte d'une validation qui peut déclencher un coup critique. */
export interface RandomEventContext extends EventContext {
  rng: Rng;
}
