import { describe, expect, it } from 'vitest';
import type { Quest, QuestStatus } from '../../src/core/models';
import {
  ALLOWED_TRANSITIONS,
  activateQuest,
  activeQuest,
  applyStepValidation,
  canTransition,
  changeStatus,
  currentStep,
  finishQuestWithoutSteps,
  remainingSteps,
  stepProgress,
  type Result,
} from '../../src/core/rules';
import { local } from './helpers';

const NOW = local(2026, 12, 10, 14, 30);
const EARLIER = '2026-12-09T10:00:00.000Z';

function quest(id: string, status: QuestStatus, doneSteps = 0, totalSteps = 3): Quest {
  return {
    id,
    title: `Quête ${id}`,
    energy: 'normal',
    durationMin: null,
    status,
    steps: Array.from({ length: totalSteps }, (_, i) => ({
      id: `${id}-s${i + 1}`,
      text: `Étape ${i + 1}`,
      doneAt: i < doneSteps ? EARLIER : null,
    })),
    createdAt: EARLIER,
    completedAt: status === 'done' ? EARLIER : null,
    sourceBrainDumpId: null,
  };
}

function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`Refusé : ${r.reason}`);
  return r.value;
}

describe('table des transitions', () => {
  const all: QuestStatus[] = ['active', 'reserve', 'aside', 'done', 'archived'];
  const expected: Record<QuestStatus, QuestStatus[]> = {
    active: ['reserve', 'aside', 'done'],
    reserve: ['active', 'aside', 'archived'],
    aside: ['reserve', 'active', 'archived'],
    done: ['reserve', 'archived'],
    archived: ['reserve'],
  };

  it('correspond exactement à la table validée', () => {
    for (const from of all) {
      for (const to of all) {
        expect(canTransition(from, to), `${from} → ${to}`).toBe(expected[from].includes(to));
      }
    }
    expect(ALLOWED_TRANSITIONS).toEqual(expected);
  });

  it('une quête en cours ne s’archive pas directement', () => {
    expect(changeStatus(quest('a', 'active'), 'archived')).toEqual({
      ok: false,
      reason: 'transition_not_allowed',
    });
  });
});

describe('changer de statut', () => {
  it('mettre de côté une quête active garde ses étapes faites', () => {
    const q = unwrap(changeStatus(quest('a', 'active', 2), 'aside'));
    expect(q.status).toBe('aside');
    expect(q.steps.filter((s) => s.doneAt !== null)).toHaveLength(2);
  });

  it('archiver depuis la réserve, la mise de côté ou les quêtes terminées', () => {
    for (const from of ['reserve', 'aside', 'done'] as const) {
      expect(unwrap(changeStatus(quest('a', from), 'archived')).status).toBe('archived');
    }
  });

  it('désarchiver remet en réserve', () => {
    expect(unwrap(changeStatus(quest('a', 'archived'), 'reserve')).status).toBe('reserve');
  });

  it('refaire une quête terminée : étapes remises à zéro et completedAt vidé', () => {
    const q = unwrap(changeStatus(quest('a', 'done', 3), 'reserve'));
    expect(q.status).toBe('reserve');
    expect(q.completedAt).toBeNull();
    expect(q.steps.every((s) => s.doneAt === null)).toBe(true);
  });

  it('ne modifie jamais la quête d’origine', () => {
    const original = quest('a', 'done', 3);
    const copy = structuredClone(original);
    changeStatus(original, 'reserve');
    expect(original).toEqual(copy);
  });

  it('refuse de passer en active ou done par ce chemin', () => {
    expect(changeStatus(quest('a', 'reserve'), 'active')).toEqual({
      ok: false,
      reason: 'use_activate',
    });
    expect(changeStatus(quest('a', 'active'), 'done')).toEqual({
      ok: false,
      reason: 'use_completion',
    });
  });
});

describe('une seule quête active', () => {
  it('activer une quête renvoie l’ancienne en réserve, sans perdre ses étapes faites', () => {
    const quests = [quest('old', 'active', 2), quest('new', 'reserve'), quest('other', 'aside')];
    const result = unwrap(activateQuest(quests, 'new'));

    expect(result.filter((q) => q.status === 'active').map((q) => q.id)).toEqual(['new']);
    const old = result.find((q) => q.id === 'old');
    expect(old?.status).toBe('reserve');
    expect(old?.steps.filter((s) => s.doneAt !== null)).toHaveLength(2);
    expect(result.find((q) => q.id === 'other')?.status).toBe('aside');
  });

  it('on peut commencer une quête mise de côté', () => {
    const result = unwrap(activateQuest([quest('a', 'aside')], 'a'));
    expect(activeQuest(result)?.id).toBe('a');
  });

  it('refuse de commencer directement une quête terminée ou archivée', () => {
    for (const status of ['done', 'archived'] as const) {
      expect(activateQuest([quest('a', status)], 'a')).toEqual({
        ok: false,
        reason: 'transition_not_allowed',
      });
    }
  });

  it('activer la quête déjà active ne change rien', () => {
    const quests = [quest('a', 'active', 1), quest('b', 'reserve')];
    expect(unwrap(activateQuest(quests, 'a'))).toEqual(quests);
  });

  it('quête introuvable', () => {
    expect(activateQuest([], 'x')).toEqual({ ok: false, reason: 'quest_not_found' });
  });

  it('activeQuest renvoie undefined s’il n’y en a pas', () => {
    expect(activeQuest([quest('a', 'reserve')])).toBeUndefined();
  });
});

describe('valider une micro-étape', () => {
  it('coche l’étape avec l’heure de validation', () => {
    const { quest: q, questCompleted } = unwrap(
      applyStepValidation(quest('a', 'active', 0), 'a-s1', NOW),
    );
    expect(q.steps[0]?.doneAt).toBe(NOW.toISOString());
    expect(q.status).toBe('active');
    expect(questCompleted).toBe(false);
  });

  it('la dernière étape termine la quête', () => {
    const { quest: q, questCompleted } = unwrap(
      applyStepValidation(quest('a', 'active', 2), 'a-s3', NOW),
    );
    expect(questCompleted).toBe(true);
    expect(q.status).toBe('done');
    expect(q.completedAt).toBe(NOW.toISOString());
  });

  it('refuse une étape déjà faite (pas de décochage, pas de double validation)', () => {
    expect(applyStepValidation(quest('a', 'active', 1), 'a-s1', NOW)).toEqual({
      ok: false,
      reason: 'step_already_done',
    });
  });

  it('refuse si la quête n’est pas active', () => {
    expect(applyStepValidation(quest('a', 'reserve'), 'a-s1', NOW)).toEqual({
      ok: false,
      reason: 'quest_not_active',
    });
  });

  it('refuse une étape inconnue', () => {
    expect(applyStepValidation(quest('a', 'active'), 'zzz', NOW)).toEqual({
      ok: false,
      reason: 'step_not_found',
    });
  });
});

describe('quête sans micro-étapes', () => {
  it('« Terminer cette quête » la passe en done', () => {
    const q = unwrap(finishQuestWithoutSteps(quest('a', 'active', 0, 0), NOW));
    expect(q.status).toBe('done');
    expect(q.completedAt).toBe(NOW.toISOString());
  });

  it('s’applique aussi quand toutes les étapes restantes sont faites (étape supprimée en modifiant)', () => {
    const q = unwrap(finishQuestWithoutSteps(quest('a', 'active', 2, 2), NOW));
    expect(q.status).toBe('done');
  });

  it('refusé s’il reste des étapes ou si la quête n’est pas active', () => {
    expect(finishQuestWithoutSteps(quest('a', 'active'), NOW)).toEqual({
      ok: false,
      reason: 'quest_has_steps',
    });
    expect(finishQuestWithoutSteps(quest('a', 'reserve', 0, 0), NOW)).toEqual({
      ok: false,
      reason: 'quest_not_active',
    });
  });
});

describe('affichage de la progression', () => {
  it('« Étape 2 sur 5 » après une étape faite', () => {
    const q = quest('a', 'active', 1, 5);
    expect(stepProgress(q)).toEqual({ current: 2, total: 5 });
    expect(currentStep(q)?.id).toBe('a-s2');
    expect(remainingSteps(q)).toBe(4);
  });

  it('rien à afficher pour une quête sans étapes', () => {
    const q = quest('a', 'active', 0, 0);
    expect(stepProgress(q)).toBeNull();
    expect(currentStep(q)).toBeUndefined();
    expect(remainingSteps(q)).toBe(0);
  });
});
