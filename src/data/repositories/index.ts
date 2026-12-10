import type { TinyPalDb } from '../db';
import { brainDumpsRepo } from './brainDumps';
import { eventsRepo } from './events';
import { progressRepo } from './progress';
import { questsRepo } from './quests';
import { settingsRepo } from './settings';

export { brainDumpsRepo, eventsRepo, progressRepo, questsRepo, settingsRepo };
export type { BrainDumpsRepo } from './brainDumps';
export type { EventsRepo } from './events';
export type { ProgressRepo } from './progress';
export type { QuestsRepo } from './quests';
export type { SettingsRepo } from './settings';

/** Tous les dépôts d'une base, regroupés. */
export function repositories(db: TinyPalDb) {
  return {
    quests: questsRepo(db),
    brainDumps: brainDumpsRepo(db),
    events: eventsRepo(db),
    progress: progressRepo(db),
    settings: settingsRepo(db),
  };
}

export type Repositories = ReturnType<typeof repositories>;
