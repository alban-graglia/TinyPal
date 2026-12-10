import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { TinyPalDb } from '../../src/data/db';
import { repositories } from '../../src/data/repositories';

const opened: TinyPalDb[] = [];
let counter = 0;

/** Base neuve et vide pour un test (nom unique), supprimée après le test. */
export function freshDb() {
  const db = new TinyPalDb(`test-${++counter}-${Math.random().toString(36).slice(2)}`);
  opened.push(db);
  return { db, repos: repositories(db) };
}

afterEach(async () => {
  await Promise.all(opened.splice(0).map((db) => db.delete()));
});
