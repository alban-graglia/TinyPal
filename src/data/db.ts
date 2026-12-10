import Dexie, { type Table } from 'dexie';
import type { BrainDump, GameEvent, Progress, Quest, Settings } from '../core/models';

/** Une ligne de la table `meta` : petites données uniques (progression, réglages). */
export type MetaRow =
  | { key: 'progress'; value: Progress }
  | { key: 'settings'; value: Settings };

export type MetaKey = MetaRow['key'];

/**
 * Base de données locale (IndexedDB via Dexie).
 * Les index (après le premier champ, qui est la clé) servent aux recherches rapides.
 * Toute modification du schéma passe par une nouvelle `version(n)`, jamais en modifiant une ancienne.
 */
export class TinyPalDb extends Dexie {
  quests!: Table<Quest, string>;
  brainDumps!: Table<BrainDump, string>;
  events!: Table<GameEvent, string>;
  meta!: Table<MetaRow, MetaKey>;

  constructor(name = 'tinypal') {
    super(name);
    this.version(1).stores({
      quests: 'id, status',
      brainDumps: 'id, state, createdAt',
      events: 'id, dayKey, type, at',
      meta: 'key',
    });
  }
}

/** Base partagée par l'appli. Les tests créent leurs propres bases. */
let shared: TinyPalDb | null = null;

export function getDb(): TinyPalDb {
  shared ??= new TinyPalDb();
  return shared;
}
