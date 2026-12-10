import type { Progress } from '../../core/models';
import type { TinyPalDb } from '../db';

/** Accès à la progression (xpTotal). Le niveau n'est jamais stocké. */
export function progressRepo(db: TinyPalDb) {
  return {
    /** Progression actuelle, 0 XP si rien n'est encore enregistré. */
    get: async (): Promise<Progress> => {
      const row = await db.meta.get('progress');
      return row?.key === 'progress' ? row.value : { xpTotal: 0 };
    },

    set: async (progress: Progress): Promise<void> => {
      await db.meta.put({ key: 'progress', value: progress });
    },
  };
}

export type ProgressRepo = ReturnType<typeof progressRepo>;
