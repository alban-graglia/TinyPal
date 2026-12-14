import '../data/helpers';
import { describe, expect, it, vi } from 'vitest';

// La base partagée de l'appli n'est pas utilisée ici : chaque test crée son propre store.
vi.mock('../../src/data/db', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/data/db')>();
  return { ...original, getDb: () => new original.TinyPalDb(`store-shared-${Math.random()}`) };
});

const { AppStore } = await import('../../src/app/store.svelte');
const { freshDb } = await import('../data/helpers');

function newStore() {
  const { db } = freshDb();
  // Hasard fixé sans coup critique : les XP attendues sont toujours les mêmes.
  return new AppStore(db, () => 0.5);
}

describe('état de l’appli', () => {
  it('démarre vide : 0 XP, première ouverture', async () => {
    const store = newStore();
    await store.refresh();
    expect(store.ready).toBe(true);
    expect(store.xpTotal).toBe(0);
    expect(store.settings.onboardingDone).toBe(false);
    expect(store.activeQuest).toBeUndefined();
  });

  it('la première quête créée termine l’écran de première ouverture', async () => {
    const store = newStore();
    await store.refresh();
    const r = await store.createQuest({ title: 'Ranger' }, true);
    expect(r.ok).toBe(true);
    expect(store.settings.onboardingDone).toBe(true);
    expect(store.activeQuest?.title).toBe('Ranger');
  });

  it('une quête refusée ne termine pas la première ouverture', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: '   ' }, true);
    expect(store.settings.onboardingDone).toBe(false);
  });

  it('beforeRefresh est appelé avant que les nouvelles données arrivent', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Q', steps: ['Seule étape'] }, true);
    const quest = store.activeQuest!;

    let activeSeenInCallback: string | undefined = 'pas appelé';
    const result = await store.validateStep(quest.id, quest.steps[0]!.id, () => {
      activeSeenInCallback = store.activeQuest?.id;
    });

    // Pendant le callback, la quête apparaît encore active (anciennes données)…
    expect(activeSeenInCallback).toBe(quest.id);
    // … puis les données sont relues : quête terminée, XP à jour.
    expect(result.ok && result.value.xpGained).toBe(125);
    expect(store.activeQuest).toBeUndefined();
    expect(store.xpTotal).toBe(125);
    expect(store.questsDoneToday()).toBe(1);
  });

  it('tirage : seulement les quêtes en réserve compatibles, avec le hasard fourni', async () => {
    const { db } = freshDb();
    const store = new AppStore(db, () => 0.99);
    await store.refresh();
    await store.createQuest({ title: 'Faible', energy: 'low' }, false);
    await store.createQuest({ title: 'Forte', energy: 'high' }, false);
    await store.createQuest({ title: 'En cours', energy: 'low' }, true);

    const low = store.draw('low', null);
    expect(low.candidateCount).toBe(1);
    expect(low.quest?.title).toBe('Faible');

    const high = store.draw('high', null);
    expect(high.candidateCount).toBe(2);
    // 0.99 → dernière candidate ; en excluant celle-ci, l'autre sort.
    const again = store.draw('high', high.quest!.id);
    expect(again.quest?.id).not.toBe(high.quest!.id);
  });

  it('tirage sans candidate : aucune quête proposée', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Forte', energy: 'high' }, false);
    expect(store.draw('low', null)).toEqual({ quest: null, candidateCount: 0 });
  });

  it('sélectionner depuis le tirage renvoie l’ancienne quête active en réserve', async () => {
    const store = newStore();
    await store.refresh();
    const a = await store.createQuest({ title: 'A' }, true);
    const b = await store.createQuest({ title: 'B' }, false);
    if (!a.ok || !b.ok) throw new Error('création refusée');
    const r = await store.startQuest(b.value.quest.id);
    expect(r.ok && r.value.previousActiveId).toBe(a.value.quest.id);
    expect(store.activeQuest?.title).toBe('B');
  });

  it('vide-cerveau : +5 XP, puis 0 au-delà de 10 dans la journée, idée toujours notée', async () => {
    const store = newStore();
    await store.refresh();
    const gains: number[] = [];
    for (let i = 0; i < 11; i++) {
      const r = await store.captureIdea(`idée ${i}`);
      gains.push(r.ok ? r.value.xpGained : -1);
    }
    expect(gains).toEqual([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0]);
    expect(store.xpTotal).toBe(50);
    expect(await store.repos.brainDumps.getAll()).toHaveLength(11);
  });

  it('vide-cerveau : une idée vide n’est pas notée', async () => {
    const store = newStore();
    await store.refresh();
    expect(await store.captureIdea('   ')).toEqual({ ok: false, reason: 'text_empty' });
    expect(store.xpTotal).toBe(0);
  });

  it('mettre de côté libère l’accueil', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Q' }, true);
    await store.setAside(store.activeQuest!.id);
    expect(store.activeQuest).toBeUndefined();
    expect(store.quests[0]?.status).toBe('aside');
    expect(store.reserveCount).toBe(0);
  });

  it('tiroir : les idées notées sont lues, archivées puis ressorties', async () => {
    const store = newStore();
    await store.refresh();
    await store.captureIdea('Acheter du pain');
    expect(store.brainDumps.map((i) => i.text)).toEqual(['Acheter du pain']);
    const id = store.brainDumps[0]!.id;
    await store.setIdeaArchived(id, true);
    expect(store.brainDumps[0]?.state).toBe('archived');
    await store.setIdeaArchived(id, false);
    expect(store.brainDumps[0]?.state).toBe('inbox');
  });

  it('tiroir : archiver puis « Annuler » remet la quête comme avant', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Q' }, false);
    const before = store.quests[0]!;
    await store.setQuestStatus(before.id, 'archived');
    expect(store.quests[0]?.status).toBe('archived');
    await store.undoArchiveQuest(before);
    expect(store.quests[0]).toEqual(before);
  });

  it('réglages : export puis import redonne les mêmes données', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Garder ça' }, false);
    await store.updateSettings({ companion: 'otter' });
    const { fileName, json } = await store.exportBackup(new Date(2026, 11, 10));
    expect(fileName).toBe('tinypal-sauvegarde-2026-12-10.json');

    const other = newStore();
    await other.refresh();
    expect(other.checkBackup(json).ok).toBe(true);
    expect((await other.importBackup(json)).ok).toBe(true);
    expect(other.quests.map((q) => q.title)).toEqual(['Garder ça']);
    expect(other.companion).toBe('otter');
  });

  it('réglages : tout remettre à zéro ramène à la première ouverture', async () => {
    const store = newStore();
    await store.refresh();
    await store.createQuest({ title: 'Q', steps: ['A'] }, true);
    await store.validateStep(store.activeQuest!.id, store.activeQuest!.steps[0]!.id);
    await store.captureIdea('idée');
    await store.resetAll();
    expect(store.quests).toEqual([]);
    expect(store.brainDumps).toEqual([]);
    expect(store.xpTotal).toBe(0);
    expect(store.settings.onboardingDone).toBe(false);
  });
});
