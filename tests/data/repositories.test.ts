import { describe, expect, it } from 'vitest';
import { captureBrainDump, completeQuest, validateStep } from '../../src/core/gamification';
import { DEFAULT_SETTINGS, type BrainDump, type Quest } from '../../src/core/models';
import { NO_CRIT, ctx, local, rctx, sequentialIds } from '../core/helpers';
import { freshDb } from './helpers';

function quest(id: string, status: Quest['status'] = 'reserve'): Quest {
  return {
    id,
    title: `Quête ${id}`,
    energy: 'normal',
    durationMin: 10,
    status,
    steps: [{ id: `${id}-s1`, text: 'Une étape', doneAt: null }],
    createdAt: '2026-12-10T08:00:00.000Z',
    completedAt: null,
    sourceBrainDumpId: null,
  };
}

function idea(id: string, createdAt: string, state: BrainDump['state'] = 'inbox'): BrainDump {
  return { id, text: `Idée ${id}`, createdAt, state, questId: null };
}

describe('quêtes', () => {
  it('enregistre puis relit une quête à l’identique', async () => {
    const { repos } = freshDb();
    const q = quest('a');
    await repos.quests.put(q);
    expect(await repos.quests.get('a')).toEqual(q);
  });

  it('put remplace une quête existante', async () => {
    const { repos } = freshDb();
    await repos.quests.put(quest('a'));
    await repos.quests.put({ ...quest('a'), title: 'Nouveau titre' });
    expect(await repos.quests.getAll()).toHaveLength(1);
    expect((await repos.quests.get('a'))?.title).toBe('Nouveau titre');
  });

  it('recherche par statut et quête active', async () => {
    const { repos } = freshDb();
    await repos.quests.putMany([quest('a', 'active'), quest('b'), quest('c'), quest('d', 'aside')]);
    expect((await repos.quests.getByStatus('reserve')).map((q) => q.id).sort()).toEqual(['b', 'c']);
    expect((await repos.quests.getActive())?.id).toBe('a');
  });

  it('pas de quête active : undefined', async () => {
    const { repos } = freshDb();
    expect(await repos.quests.getActive()).toBeUndefined();
  });

  it('suppression définitive', async () => {
    const { repos } = freshDb();
    await repos.quests.put(quest('a', 'archived'));
    await repos.quests.delete('a');
    expect(await repos.quests.get('a')).toBeUndefined();
  });
});

describe('vide-cerveaux', () => {
  it('liste par état, les plus récentes en premier', async () => {
    const { repos } = freshDb();
    await repos.brainDumps.put(idea('vieille', '2026-12-01T10:00:00.000Z'));
    await repos.brainDumps.put(idea('recente', '2026-12-10T10:00:00.000Z'));
    await repos.brainDumps.put(idea('archivee', '2026-12-11T10:00:00.000Z', 'archived'));
    expect((await repos.brainDumps.getByState('inbox')).map((b) => b.id)).toEqual(['recente', 'vieille']);
  });
});

describe('journal d’événements', () => {
  const NOW = local(2026, 12, 10, 14);

  it('ajoute et relit dans l’ordre chronologique', async () => {
    const { repos } = freshDb();
    const newId = sequentialIds('ev');
    const later = completeQuest({ questId: 'q' }, ctx(local(2026, 12, 10, 15), newId));
    const earlier = validateStep({ questId: 'q', stepId: 's' }, rctx(NOW, NO_CRIT, newId));
    await repos.events.add(later);
    await repos.events.add(earlier);
    expect(await repos.events.getAll()).toEqual([earlier, later]);
  });

  it('refuse un événement au même identifiant (le journal ne se réécrit pas)', async () => {
    const { repos } = freshDb();
    const e = completeQuest({ questId: 'q' }, ctx(NOW));
    await repos.events.add(e);
    await expect(repos.events.add({ ...e, xp: 9999 })).rejects.toThrow();
    expect((await repos.events.getAll())[0]?.xp).toBe(100);
  });

  it('retrouve les événements d’un jour de référence', async () => {
    const { repos } = freshDb();
    const newId = sequentialIds('ev');
    await repos.events.addMany([
      captureBrainDump({ brainDumpId: 'b1' }, [], ctx(local(2026, 12, 9, 22), newId)),
      captureBrainDump({ brainDumpId: 'b2' }, [], ctx(local(2026, 12, 10, 3), newId)), // compte pour le 9
      captureBrainDump({ brainDumpId: 'b3' }, [], ctx(local(2026, 12, 10, 9), newId)),
    ]);
    const day9 = await repos.events.getByDay('2026-12-09');
    expect(day9.map((e) => e.type === 'braindump_captured' && e.brainDumpId)).toEqual(['b1', 'b2']);
  });
});

describe('progression', () => {
  it('0 XP au départ', async () => {
    const { repos } = freshDb();
    expect(await repos.progress.get()).toEqual({ xpTotal: 0 });
  });

  it('enregistre l’XP totale', async () => {
    const { repos } = freshDb();
    await repos.progress.set({ xpTotal: 4750 });
    expect(await repos.progress.get()).toEqual({ xpTotal: 4750 });
  });
});

describe('réglages', () => {
  it('valeurs par défaut au départ', async () => {
    const { repos } = freshDb();
    expect(await repos.settings.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('update ne modifie que les réglages donnés', async () => {
    const { repos } = freshDb();
    await repos.settings.update({ companion: 'otter' });
    const after = await repos.settings.update({ soundOn: false });
    expect(after).toEqual({ ...DEFAULT_SETTINGS, companion: 'otter', soundOn: false });
    expect(await repos.settings.get()).toEqual(after);
  });

  it('les réglages par défaut ne sont jamais modifiés', async () => {
    const { repos } = freshDb();
    await repos.settings.update({ volume: 0.8 });
    expect(DEFAULT_SETTINGS.volume).toBe(0.3);
  });
});

describe('isolation', () => {
  it('chaque test a sa propre base vide', async () => {
    const { repos } = freshDb();
    expect(await repos.quests.getAll()).toEqual([]);
    expect(await repos.events.getAll()).toEqual([]);
  });
});
