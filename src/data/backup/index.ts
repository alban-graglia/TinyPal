import type { AppData } from '../../core/models';
import {
  createBackup,
  ok,
  refuse,
  validateBackup,
  type BackupRefusal,
  type Result,
  type ValidatedBackup,
} from '../../core/rules';
import type { TinyPalDb } from '../db';
import { repositories } from '../repositories';

/** Lit toutes les données de l'appli. */
export async function readAppData(db: TinyPalDb): Promise<AppData> {
  const repos = repositories(db);
  return db.transaction('r', [db.quests, db.brainDumps, db.events, db.meta], async () => ({
    quests: await repos.quests.getAll(),
    brainDumps: await repos.brainDumps.getAll(),
    events: await repos.events.getAll(),
    progress: await repos.progress.get(),
    settings: await repos.settings.get(),
  }));
}

/** Texte JSON du fichier de sauvegarde (lisible, avec indentation). */
export async function exportBackupJson(db: TinyPalDb, now: Date): Promise<string> {
  return JSON.stringify(createBackup(await readAppData(db), now), null, 2);
}

/** Nom du fichier proposé au téléchargement, ex. tinypal-sauvegarde-2026-12-10.json */
export function backupFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `tinypal-sauvegarde-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export type ImportRefusal = 'invalid_json' | BackupRefusal;

export interface ImportOutcome {
  /** Vrai si l'XP totale du fichier a été corrigée d'après le journal. */
  xpCorrected: boolean;
  /** XP totale après import. */
  xpTotal: number;
}

/**
 * Vérifie un fichier de sauvegarde sans rien écrire
 * (pour ne demander « Cela remplacera tes données actuelles. » que si le fichier est valable).
 */
export function checkBackupJson(text: string): Result<ValidatedBackup, ImportRefusal> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return refuse('invalid_json');
  }
  return validateBackup(parsed);
}

/** « Tout remettre à zéro » : efface quêtes, idées, journal, XP et réglages, en une seule fois. */
export async function resetAllData(db: TinyPalDb): Promise<void> {
  await db.transaction('rw', [db.quests, db.brainDumps, db.events, db.meta], async () => {
    await Promise.all([db.quests.clear(), db.brainDumps.clear(), db.events.clear(), db.meta.clear()]);
  });
}

/**
 * Remplace toutes les données par celles d'un fichier de sauvegarde.
 * Le fichier est entièrement vérifié avant d'écrire quoi que ce soit ;
 * le remplacement se fait en une seule transaction (tout ou rien).
 * La confirmation « Cela remplacera tes données actuelles. » est demandée par l'interface avant l'appel.
 */
export async function importBackupJson(
  db: TinyPalDb,
  text: string,
): Promise<Result<ImportOutcome, ImportRefusal>> {
  const validated = checkBackupJson(text);
  if (!validated.ok) return validated;
  const { data, xpCorrected } = validated.value;

  await db.transaction('rw', [db.quests, db.brainDumps, db.events, db.meta], async () => {
    await Promise.all([db.quests.clear(), db.brainDumps.clear(), db.events.clear(), db.meta.clear()]);
    const repos = repositories(db);
    await repos.quests.putMany(data.quests);
    await db.brainDumps.bulkPut(data.brainDumps);
    await repos.events.addMany(data.events);
    await repos.progress.set(data.progress);
    await repos.settings.set(data.settings);
  });

  return ok({ xpCorrected, xpTotal: data.progress.xpTotal });
}
