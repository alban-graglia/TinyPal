import type { BrainDump } from './brainDump';
import type { GameEvent } from './gameEvent';
import type { Progress } from './progress';
import type { Quest } from './quest';
import type { Settings } from './settings';

/** Version actuelle du format de sauvegarde. */
export const BACKUP_SCHEMA_VERSION = 1;

/** Toutes les données de l'appli. */
export interface AppData {
  quests: Quest[];
  brainDumps: BrainDump[];
  events: GameEvent[];
  progress: Progress;
  settings: Settings;
}

/** Fichier de sauvegarde JSON. */
export interface BackupFile extends AppData {
  /** Version du format, pour pouvoir le faire évoluer. */
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  /** Moment de l'export (date ISO). */
  exportedAt: string;
}
