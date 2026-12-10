import { DEFAULT_SETTINGS, type Settings } from '../../core/models';
import type { TinyPalDb } from '../db';

/** Accès aux réglages. */
export function settingsRepo(db: TinyPalDb) {
  const get = async (): Promise<Settings> => {
    const row = await db.meta.get('settings');
    // Les valeurs par défaut complètent un réglage ajouté dans une version plus récente.
    return row?.key === 'settings' ? { ...DEFAULT_SETTINGS, ...row.value } : { ...DEFAULT_SETTINGS };
  };

  return {
    /** Réglages actuels, valeurs par défaut si rien n'est enregistré. */
    get,

    set: async (settings: Settings): Promise<void> => {
      await db.meta.put({ key: 'settings', value: settings });
    },

    /** Modifie seulement certains réglages, garde les autres. */
    update: async (changes: Partial<Settings>): Promise<Settings> => {
      return db.transaction('rw', db.meta, async () => {
        const next = { ...(await get()), ...changes };
        await db.meta.put({ key: 'settings', value: next });
        return next;
      });
    },
  };
}

export type SettingsRepo = ReturnType<typeof settingsRepo>;
