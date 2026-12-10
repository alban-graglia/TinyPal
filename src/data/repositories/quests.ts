import type { Quest, QuestStatus } from '../../core/models';
import type { TinyPalDb } from '../db';

/** Accès aux quêtes. Aucune règle ici : elles sont dans core/rules. */
export function questsRepo(db: TinyPalDb) {
  return {
    getAll: (): Promise<Quest[]> => db.quests.toArray(),

    get: (id: string): Promise<Quest | undefined> => db.quests.get(id),

    getByStatus: (status: QuestStatus): Promise<Quest[]> =>
      db.quests.where('status').equals(status).toArray(),

    /** La quête active, s'il y en a une. */
    getActive: (): Promise<Quest | undefined> =>
      db.quests.where('status').equals('active').first(),

    /** Crée ou remplace une quête. */
    put: async (quest: Quest): Promise<void> => {
      await db.quests.put(quest);
    },

    /** Crée ou remplace plusieurs quêtes d'un coup. */
    putMany: async (quests: readonly Quest[]): Promise<void> => {
      await db.quests.bulkPut([...quests]);
    },

    /** Suppression définitive (seulement depuis les archives, côté interface). */
    delete: (id: string): Promise<void> => db.quests.delete(id),
  };
}

export type QuestsRepo = ReturnType<typeof questsRepo>;
