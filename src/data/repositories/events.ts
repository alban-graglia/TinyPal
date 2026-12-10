import type { GameEvent } from '../../core/models';
import type { TinyPalDb } from '../db';

/**
 * Accès au journal d'événements.
 * Un événement écrit n'est jamais modifié ni supprimé : il n'y a ni `put` ni `delete`.
 * `add` refuse un identifiant déjà présent.
 */
export function eventsRepo(db: TinyPalDb) {
  return {
    add: async (event: GameEvent): Promise<void> => {
      await db.events.add(event);
    },

    addMany: async (events: readonly GameEvent[]): Promise<void> => {
      await db.events.bulkAdd([...events]);
    },

    /** Tout le journal, du plus ancien au plus récent. */
    getAll: (): Promise<GameEvent[]> => db.events.orderBy('at').toArray(),

    /** Événements d'un jour de référence (AAAA-MM-JJ). */
    getByDay: (dayKey: string): Promise<GameEvent[]> =>
      db.events.where('dayKey').equals(dayKey).sortBy('at'),
  };
}

export type EventsRepo = ReturnType<typeof eventsRepo>;
