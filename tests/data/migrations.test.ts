import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/models';
import { TinyPalDb } from '../../src/data/db';
import { repositories } from '../../src/data/repositories';

const names: string[] = [];

/** Crée une base telle que la laissait la 1.0.0 (schéma version 1), avec ces réglages. */
async function oldDb(settings: object): Promise<string> {
  const name = `migration-${names.length}-${Math.random().toString(36).slice(2)}`;
  names.push(name);
  const old = new Dexie(name);
  old.version(1).stores({
    quests: 'id, status',
    brainDumps: 'id, state, createdAt',
    events: 'id, dayKey, type, at',
    meta: 'key',
  });
  await old.table('meta').put({ key: 'settings', value: settings });
  old.close();
  return name;
}

afterEach(async () => {
  await Promise.all(names.splice(0).map((name) => Dexie.delete(name)));
});

describe('mise à jour de la base (1.0.0 → 1.0.1)', () => {
  it('le raton choisi en 1.0.0 (« racoon ») reste le compagnon, sous son nouveau nom', async () => {
    const name = await oldDb({ ...DEFAULT_SETTINGS, companion: 'racoon', volume: 0.7 });
    const db = new TinyPalDb(name);
    expect(await repositories(db).settings.get()).toEqual({
      ...DEFAULT_SETTINGS,
      companion: 'raccoon',
      volume: 0.7,
    });
    db.close();
  });

  it('un autre compagnon n’est pas touché', async () => {
    const name = await oldDb({ ...DEFAULT_SETTINGS, companion: 'otter' });
    const db = new TinyPalDb(name);
    expect((await repositories(db).settings.get()).companion).toBe('otter');
    db.close();
  });
});
