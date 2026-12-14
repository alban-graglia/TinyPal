import { describe, expect, it } from 'vitest';
import type { Step } from '../../src/core/models';
import type { Result } from '../../src/core/rules';
import { createActions, type ActionDeps } from '../../src/data/actions';
import { fixedRng, local, sequentialIds } from '../core/helpers';
import { freshDb } from './helpers';

const NOW = local(2026, 12, 10, 14, 30);
const NO_CRIT = fixedRng(0.5);
const CRIT = fixedRng(0);

function setup(deps: Partial<ActionDeps> = {}) {
  const { db, repos } = freshDb();
  const actions = createActions(db, { now: () => NOW, rng: NO_CRIT, newId: sequentialIds(), ...deps });
  return { db, repos, actions };
}

function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`Refusé : ${r.reason}`);
  return r.value;
}

describe('créer une quête', () => {
  it('un titre suffit : énergie normale, pas de durée, en réserve', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: '  Ranger mon bureau ' }, false));
    expect(quest).toMatchObject({
      title: 'Ranger mon bureau',
      energy: 'normal',
      durationMin: null,
      status: 'reserve',
      steps: [],
      createdAt: NOW.toISOString(),
    });
    expect(await repos.quests.get(quest.id)).toEqual(quest);
  });

  it('« Commencer maintenant » : active, l’ancienne repart en réserve', async () => {
    const { actions, repos } = setup();
    const first = unwrap(await actions.createQuest({ title: 'Première' }, true));
    const second = unwrap(await actions.createQuest({ title: 'Seconde' }, true));
    expect(second.previousActiveId).toBe(first.quest.id);
    expect((await repos.quests.getActive())?.id).toBe(second.quest.id);
    expect((await repos.quests.get(first.quest.id))?.status).toBe('reserve');
  });

  it('les lignes d’étapes vides sont ignorées', async () => {
    const { actions } = setup();
    const { quest } = unwrap(
      await actions.createQuest({ title: 'Q', steps: ['Un', '  ', '', 'Deux'] }, false),
    );
    expect(quest.steps.map((s) => s.text)).toEqual(['Un', 'Deux']);
  });

  it('refuse un titre vide, plus de 10 étapes ou une étape trop longue', async () => {
    const { actions, repos } = setup();
    expect(await actions.createQuest({ title: '   ' }, false)).toEqual({ ok: false, reason: 'title_empty' });
    const eleven = Array.from({ length: 11 }, (_, i) => `É${i}`);
    expect(await actions.createQuest({ title: 'Q', steps: eleven }, false)).toEqual({
      ok: false,
      reason: 'too_many_steps',
    });
    expect(await actions.createQuest({ title: 'Q', steps: ['a'.repeat(121)] }, false)).toEqual({
      ok: false,
      reason: 'step_too_long',
    });
    expect(await repos.quests.getAll()).toEqual([]);
  });

  it('depuis une idée : l’idée passe en « transformée » et pointe vers la quête', async () => {
    const { actions, repos } = setup();
    const { idea } = unwrap(await actions.captureIdea('appeler mamie'));
    const { quest } = unwrap(
      await actions.createQuest({ title: idea.text, sourceBrainDumpId: idea.id }, false),
    );
    expect(quest.sourceBrainDumpId).toBe(idea.id);
    expect(await repos.brainDumps.get(idea.id)).toMatchObject({ state: 'converted', questId: quest.id });
  });

  it('idée introuvable : rien n’est créé (tout ou rien)', async () => {
    const { actions, repos } = setup();
    expect(await actions.createQuest({ title: 'Q', sourceBrainDumpId: 'nope' }, true)).toEqual({
      ok: false,
      reason: 'idea_not_found',
    });
    expect(await repos.quests.getAll()).toEqual([]);
  });
});

describe('valider les étapes jusqu’au bout', () => {
  it('quête de 3 étapes : +25, +25, puis +125 et la quête est terminée', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B', 'C'] }, true));
    const [s1, s2, s3] = quest.steps.map((s) => s.id) as [string, string, string];

    const r1 = unwrap(await actions.validateStep(quest.id, s1));
    expect(r1).toMatchObject({ xpGained: 25, xpTotal: 25, stepNumber: 1, remainingSteps: 2, questCompleted: false, critical: false });

    const r2 = unwrap(await actions.validateStep(quest.id, s2));
    expect(r2).toMatchObject({ xpGained: 25, xpTotal: 50, remainingSteps: 1 });

    const r3 = unwrap(await actions.validateStep(quest.id, s3));
    expect(r3).toMatchObject({ xpGained: 125, xpTotal: 175, remainingSteps: 0, questCompleted: true });
    expect(r3.quest.status).toBe('done');

    expect(await repos.progress.get()).toEqual({ xpTotal: 175 });
    const types = (await repos.events.getAll()).map((e) => e.type);
    expect(types).toEqual(['step_done', 'step_done', 'step_done', 'quest_done']);
  });

  it('coup critique sur la dernière étape : +150', async () => {
    const { actions } = setup({ rng: CRIT });
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A'] }, true));
    const r = unwrap(await actions.validateStep(quest.id, quest.steps[0]!.id));
    expect(r).toMatchObject({ xpGained: 150, critical: true, questCompleted: true });
  });

  it('un double tap ne valide pas l’étape suivante', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B'] }, true));
    const s1 = quest.steps[0]!.id;
    unwrap(await actions.validateStep(quest.id, s1));
    expect(await actions.validateStep(quest.id, s1)).toEqual({ ok: false, reason: 'step_already_done' });
    expect(await repos.progress.get()).toEqual({ xpTotal: 25 });
  });

  it('signale le passage de niveau', async () => {
    const { actions, repos } = setup();
    await repos.progress.set({ xpTotal: 990 });
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B'] }, true));
    const r = unwrap(await actions.validateStep(quest.id, quest.steps[0]!.id));
    expect(r.levelReached).toBe(1);
    const r2 = unwrap(await actions.validateStep(quest.id, quest.steps[1]!.id));
    expect(r2.levelReached).toBeNull();
  });

  it('si l’écriture échoue en route, rien n’est gardé (ni étape cochée, ni XP)', async () => {
    // Identifiants tous identiques : le 2e événement (fin de quête) entre en conflit avec le 1er.
    let n = 0;
    const { actions, repos } = setup({ newId: () => (n++ < 2 ? `setup-${n}` : 'same') });
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A'] }, true));
    await expect(actions.validateStep(quest.id, quest.steps[0]!.id)).rejects.toThrow();
    expect((await repos.quests.get(quest.id))?.steps[0]?.doneAt).toBeNull();
    expect((await repos.quests.get(quest.id))?.status).toBe('active');
    expect(await repos.progress.get()).toEqual({ xpTotal: 0 });
    expect(await repos.events.getAll()).toEqual([]);
  });
});

describe('quête sans étapes', () => {
  it('« Terminer cette quête » : +100', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q' }, true));
    const r = unwrap(await actions.finishQuest(quest.id));
    expect(r).toMatchObject({ xpGained: 100, xpTotal: 100 });
    expect(r.quest.status).toBe('done');
  });

  it('après suppression de la dernière étape restante, on peut la terminer', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B'] }, true));
    const [a] = quest.steps;
    unwrap(await actions.validateStep(quest.id, a!.id));
    unwrap(await actions.updateQuest(quest.id, { steps: [{ id: a!.id, text: 'A' }] }));
    expect(unwrap(await actions.finishQuest(quest.id))).toMatchObject({ xpGained: 100, xpTotal: 125 });
  });

  it('refusé tant qu’il reste des étapes', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A'] }, true));
    expect(await actions.finishQuest(quest.id)).toEqual({ ok: false, reason: 'quest_has_steps' });
  });
});

describe('modifier une quête', () => {
  it('garde l’état des étapes existantes et ajoute les nouvelles', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B'] }, true));
    const [a, b] = quest.steps as [Step, Step];
    unwrap(await actions.validateStep(quest.id, a.id));
    const updated = unwrap(
      await actions.updateQuest(quest.id, {
        title: 'Nouveau',
        steps: [{ id: a.id, text: 'A modifiée' }, { id: b.id, text: 'B' }, { text: 'C' }],
      }),
    );
    expect(updated.title).toBe('Nouveau');
    expect(updated.steps.map((s) => [s.text, s.doneAt !== null])).toEqual([
      ['A modifiée', true],
      ['B', false],
      ['C', false],
    ]);
  });

  it('enregistre le nouvel ordre des étapes, chacune garde son état', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B', 'C'] }, true));
    const [a, b, c] = quest.steps as [Step, Step, Step];
    unwrap(await actions.validateStep(quest.id, a.id));
    const updated = unwrap(
      await actions.updateQuest(quest.id, {
        steps: [{ id: a.id, text: 'A' }, { id: c.id, text: 'C' }, { id: b.id, text: 'B' }],
      }),
    );
    expect(updated.steps.map((s) => [s.id, s.doneAt !== null])).toEqual([
      [a.id, true],
      [c.id, false],
      [b.id, false],
    ]);
  });

  it('supprimer une étape faite ne retire jamais d’XP', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A', 'B'] }, true));
    const [a, b] = quest.steps as [Step, Step];
    unwrap(await actions.validateStep(quest.id, a.id));
    unwrap(await actions.updateQuest(quest.id, { steps: [{ id: b.id, text: 'B' }] }));
    expect(await repos.progress.get()).toEqual({ xpTotal: 25 });
    expect(await repos.events.getAll()).toHaveLength(1);
  });

  it('refusé pour une quête terminée ou archivée', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q' }, true));
    unwrap(await actions.finishQuest(quest.id));
    expect(await actions.updateQuest(quest.id, { title: 'X' })).toEqual({
      ok: false,
      reason: 'quest_not_editable',
    });
  });
});

describe('statuts', () => {
  it('commencer une quête depuis le tiroir signale l’ancienne', async () => {
    const { actions, repos } = setup();
    const a = unwrap(await actions.createQuest({ title: 'A' }, true)).quest;
    const b = unwrap(await actions.createQuest({ title: 'B' }, false)).quest;
    expect(unwrap(await actions.startQuest(b.id))).toEqual({ previousActiveId: a.id });
    expect((await repos.quests.getActive())?.id).toBe(b.id);
  });

  it('commencer sans quête active : previousActiveId = null', async () => {
    const { actions } = setup();
    const a = unwrap(await actions.createQuest({ title: 'A' }, false)).quest;
    expect(unwrap(await actions.startQuest(a.id))).toEqual({ previousActiveId: null });
  });

  it('refaire une quête terminée : étapes à zéro, elle rapporte de nouveau', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A'] }, true));
    unwrap(await actions.validateStep(quest.id, quest.steps[0]!.id));
    const redo = unwrap(await actions.setQuestStatus(quest.id, 'reserve'));
    expect(redo.steps[0]?.doneAt).toBeNull();
    unwrap(await actions.startQuest(quest.id));
    const again = unwrap(await actions.validateStep(quest.id, quest.steps[0]!.id));
    expect(again).toMatchObject({ xpGained: 125, xpTotal: 250 });
  });

  it('annuler l’archivage d’une quête terminée la remet terminée (étapes faites conservées)', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q', steps: ['A'] }, true));
    unwrap(await actions.validateStep(quest.id, quest.steps[0]!.id));
    const before = (await repos.quests.get(quest.id))!;
    unwrap(await actions.setQuestStatus(quest.id, 'archived'));
    unwrap(await actions.undoArchiveQuest(before));
    expect(await repos.quests.get(quest.id)).toEqual(before);
    expect(before.status).toBe('done');
    expect(before.steps[0]?.doneAt).not.toBeNull();
  });

  it('annuler l’archivage est refusé si la quête n’est plus archivée', async () => {
    const { actions } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q' }, false));
    expect(await actions.undoArchiveQuest(quest)).toEqual({ ok: false, reason: 'transition_not_allowed' });
  });

  it('suppression définitive seulement depuis les archives, l’XP reste', async () => {
    const { actions, repos } = setup();
    const { quest } = unwrap(await actions.createQuest({ title: 'Q' }, true));
    unwrap(await actions.finishQuest(quest.id));
    expect(await actions.deleteQuestForGood(quest.id)).toEqual({ ok: false, reason: 'quest_not_archived' });
    unwrap(await actions.setQuestStatus(quest.id, 'archived'));
    unwrap(await actions.deleteQuestForGood(quest.id));
    expect(await repos.quests.get(quest.id)).toBeUndefined();
    expect(await repos.progress.get()).toEqual({ xpTotal: 100 });
  });
});

describe('vide-cerveau', () => {
  it('note une idée : +5 XP, puis 0 au-delà de 10 dans la journée', async () => {
    const { actions, repos } = setup();
    const gains: number[] = [];
    for (let i = 0; i < 12; i++) gains.push(unwrap(await actions.captureIdea(`idée ${i}`)).xpGained);
    expect(gains).toEqual([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0]);
    expect(await repos.progress.get()).toEqual({ xpTotal: 50 });
    expect(await repos.brainDumps.getAll()).toHaveLength(12);
  });

  it('le plafond repart le lendemain à 4 h', async () => {
    let now = local(2026, 12, 10, 20);
    const { actions } = setup({ now: () => now });
    for (let i = 0; i < 10; i++) unwrap(await actions.captureIdea(`i${i}`));
    now = local(2026, 12, 11, 3, 59);
    expect(unwrap(await actions.captureIdea('nuit')).xpGained).toBe(0);
    now = local(2026, 12, 11, 4, 0);
    expect(unwrap(await actions.captureIdea('matin')).xpGained).toBe(5);
  });

  it('refuse une idée vide, sans rien écrire', async () => {
    const { actions, repos } = setup();
    expect(await actions.captureIdea('  ')).toEqual({ ok: false, reason: 'text_empty' });
    expect(await repos.brainDumps.getAll()).toEqual([]);
    expect(await repos.events.getAll()).toEqual([]);
  });

  it('modifier, archiver, désarchiver, supprimer', async () => {
    const { actions, repos } = setup();
    const { idea } = unwrap(await actions.captureIdea('brouillon'));
    expect(unwrap(await actions.updateIdeaText(idea.id, ' propre ')).text).toBe('propre');
    expect(await actions.deleteIdeaForGood(idea.id)).toEqual({ ok: false, reason: 'idea_not_archived' });
    expect(unwrap(await actions.setIdeaArchived(idea.id, true)).state).toBe('archived');
    expect(unwrap(await actions.setIdeaArchived(idea.id, false)).state).toBe('inbox');
    unwrap(await actions.setIdeaArchived(idea.id, true));
    unwrap(await actions.deleteIdeaForGood(idea.id));
    expect(await repos.brainDumps.get(idea.id)).toBeUndefined();
    expect(await repos.progress.get()).toEqual({ xpTotal: 5 });
  });

  it('une idée transformée sortie des archives redevient « transformée »', async () => {
    const { actions } = setup();
    const { idea } = unwrap(await actions.captureIdea('x'));
    unwrap(await actions.createQuest({ title: 'x', sourceBrainDumpId: idea.id }, false));
    unwrap(await actions.setIdeaArchived(idea.id, true));
    expect(unwrap(await actions.setIdeaArchived(idea.id, false)).state).toBe('converted');
  });
});
