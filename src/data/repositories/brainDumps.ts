import type { BrainDump, BrainDumpState } from '../../core/models';
import type { TinyPalDb } from '../db';

/** Accès aux idées du vide-cerveau. */
export function brainDumpsRepo(db: TinyPalDb) {
  return {
    getAll: (): Promise<BrainDump[]> => db.brainDumps.toArray(),

    get: (id: string): Promise<BrainDump | undefined> => db.brainDumps.get(id),

    /** Idées dans un état donné, les plus récentes en premier (tiroir). */
    getByState: async (state: BrainDumpState): Promise<BrainDump[]> => {
      const items = await db.brainDumps.where('state').equals(state).toArray();
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    put: async (item: BrainDump): Promise<void> => {
      await db.brainDumps.put(item);
    },

    /** Suppression définitive (seulement depuis les archives, côté interface). */
    delete: (id: string): Promise<void> => db.brainDumps.delete(id),
  };
}

export type BrainDumpsRepo = ReturnType<typeof brainDumpsRepo>;
