import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/models';
import type { Result } from '../../src/core/rules';
import { createActions } from '../../src/data/actions';
import {
  backupFileName,
  checkBackupJson,
  exportBackupJson,
  importBackupJson,
  readAppData,
  resetAllData,
} from '../../src/data/backup';
import { fixedRng, local, sequentialIds } from '../core/helpers';
import { freshDb } from './helpers';

const NOW = local(2026, 12, 10, 14, 30);

function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`Refusé : ${r.reason}`);
  return r.value;
}

/** Une base avec un peu de tout : quêtes dans plusieurs états, idées, critique, réglages modifiés. */
async function populatedDb() {
  const { db, repos } = freshDb();
  // Hasard : critique au 1er tirage seulement.
  let calls = 0;
  const actions = createActions(db, {
    now: () => NOW,
    rng: () => (calls++ === 0 ? 0 : 0.5),
    newId: sequentialIds('src'),
  });
  const idea = unwrap(await actions.captureIdea('ranger le garage')).idea;
  const fromIdea = unwrap(
    await actions.createQuest(
      { title: 'Garage', steps: ['Vider', 'Trier'], energy: 'high', durationMin: 25, sourceBrainDumpId: idea.id },
      true,
    ),
  ).quest;
  unwrap(await actions.validateStep(fromIdea.id, fromIdea.steps[0]!.id));
  unwrap(await actions.validateStep(fromIdea.id, fromIdea.steps[1]!.id));
  const aside = unwrap(await actions.createQuest({ title: 'Impôts', energy: 'low' }, false)).quest;
  unwrap(await actions.setQuestStatus(aside.id, 'aside'));
  unwrap(await actions.createQuest({ title: 'En cours', steps: ['A', 'B'] }, true));
  unwrap(await actions.captureIdea('une autre idée'));
  await repos.settings.update({ companion: 'red-panda', soundOn: false });
  return db;
}

describe('export puis import', () => {
  it('une base exportée puis importée dans une base vide ressort identique', async () => {
    const source = await populatedDb();
    const json = await exportBackupJson(source, NOW);

    const { db: target } = freshDb();
    const outcome = unwrap(await importBackupJson(target, json));
    expect(outcome.xpCorrected).toBe(false);

    const before = await readAppData(source);
    const after = await readAppData(target);
    expect(after).toEqual(before);
    // Contrôle de vraisemblance : 5 (idée) + 50 (critique) + 25 + 100 (fin) + 5 (idée) = 185
    expect(after.progress.xpTotal).toBe(185);
    expect(after.settings.companion).toBe('red-panda');
  });

  it('l’import remplace les données existantes, il ne les mélange pas', async () => {
    const source = await populatedDb();
    const json = await exportBackupJson(source, NOW);

    const { db: target, repos } = freshDb();
    const actions = createActions(target, { now: () => NOW, rng: fixedRng(0.5), newId: sequentialIds('old') });
    unwrap(await actions.createQuest({ title: 'Ancienne quête locale' }, false));

    unwrap(await importBackupJson(target, json));
    const titles = (await repos.quests.getAll()).map((q) => q.title);
    expect(titles).not.toContain('Ancienne quête locale');
    expect(await readAppData(target)).toEqual(await readAppData(source));
  });

  it('après import, on peut continuer à jouer normalement', async () => {
    const source = await populatedDb();
    const { db: target, repos } = freshDb();
    unwrap(await importBackupJson(target, await exportBackupJson(source, NOW)));
    const actions = createActions(target, { now: () => NOW, rng: fixedRng(0.5), newId: sequentialIds('new') });
    const active = await repos.quests.getActive();
    const r = unwrap(await actions.validateStep(active!.id, active!.steps[0]!.id));
    expect(r.xpTotal).toBe(185 + 25);
  });
});

describe('import refusé : rien n’est modifié', () => {
  async function dbWithData() {
    const { db, repos } = freshDb();
    const actions = createActions(db, { now: () => NOW, rng: fixedRng(0.5), newId: sequentialIds() });
    unwrap(await actions.createQuest({ title: 'À garder' }, true));
    unwrap(await actions.captureIdea('idée à garder'));
    return { db, repos };
  }

  it.each([
    ['texte qui n’est pas du JSON', 'ceci n’est pas une sauvegarde', 'invalid_json'],
    ['JSON vide', '', 'invalid_json'],
    ['autre JSON', '{"hello":"world"}', 'unsupported_version'],
    ['version future', '{"schemaVersion":2}', 'unsupported_version'],
  ])('%s', async (_label, text, reason) => {
    const { db } = await dbWithData();
    const before = await readAppData(db);
    expect(await importBackupJson(db, text)).toEqual({ ok: false, reason });
    expect(await readAppData(db)).toEqual(before);
  });
});

describe('XP à l’import', () => {
  it('un xpTotal faux dans le fichier est corrigé d’après le journal', async () => {
    const source = await populatedDb();
    const file = JSON.parse(await exportBackupJson(source, NOW));
    file.progress.xpTotal = 999999;
    const { db: target, repos } = freshDb();
    expect(unwrap(await importBackupJson(target, JSON.stringify(file)))).toEqual({
      xpCorrected: true,
      xpTotal: 185,
    });
    expect(await repos.progress.get()).toEqual({ xpTotal: 185 });
  });
});

describe('nom du fichier', () => {
  it('contient la date du jour', () => {
    expect(backupFileName(local(2026, 3, 5, 9))).toBe('tinypal-sauvegarde-2026-03-05.json');
  });
});

describe('vérification avant import', () => {
  it('un fichier valable est accepté sans rien écrire', async () => {
    const db = await populatedDb();
    const text = await exportBackupJson(db, NOW);
    const { db: empty } = freshDb();
    expect(checkBackupJson(text).ok).toBe(true);
    expect((await readAppData(empty)).quests).toEqual([]);
  });

  it('un fichier abîmé est refusé', () => {
    expect(checkBackupJson('pas du JSON')).toEqual({ ok: false, reason: 'invalid_json' });
    expect(checkBackupJson('{"schemaVersion":2}')).toEqual({ ok: false, reason: 'unsupported_version' });
  });
});

describe('tout remettre à zéro', () => {
  it('efface tout : quêtes, idées, journal, XP et réglages', async () => {
    const db = await populatedDb();
    await resetAllData(db);
    const data = await readAppData(db);
    expect(data.quests).toEqual([]);
    expect(data.brainDumps).toEqual([]);
    expect(data.events).toEqual([]);
    expect(data.progress.xpTotal).toBe(0);
    expect(data.settings).toEqual(DEFAULT_SETTINGS);
  });
});
