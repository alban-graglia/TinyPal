import type { Quest, QuestStatus, Step } from '../models';
import { ok, refuse, type Result } from './result';

/**
 * Transitions de statut autorisées (docs/gamification-and-data.md, table validée).
 * Le passage à `done` ne se fait que par la fin de la quête (dernière étape validée,
 * ou « Terminer » d'une quête sans étapes), jamais par un simple changement de statut.
 */
export const ALLOWED_TRANSITIONS: Readonly<Record<QuestStatus, readonly QuestStatus[]>> = {
  active: ['reserve', 'aside', 'done'],
  reserve: ['active', 'aside', 'archived'],
  aside: ['reserve', 'active', 'archived'],
  done: ['reserve', 'archived'],
  archived: ['reserve'],
};

export function canTransition(from: QuestStatus, to: QuestStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export type QuestRefusal =
  | 'quest_not_found'
  | 'transition_not_allowed'
  | 'use_completion'
  | 'use_activate'
  | 'quest_not_active'
  | 'step_not_found'
  | 'step_already_done'
  | 'quest_has_steps';

/** La quête en cours, s'il y en a une. */
export function activeQuest(quests: readonly Quest[]): Quest | undefined {
  return quests.find((q) => q.status === 'active');
}

/** Micro-étape à afficher : la première pas encore faite. */
export function currentStep(quest: Quest): Step | undefined {
  return quest.steps.find((s) => s.doneAt === null);
}

/** Pour « Étape 2 sur 5 » : numéro de l'étape en cours et nombre total. null si la quête n'a pas d'étapes. */
export function stepProgress(quest: Quest): { current: number; total: number } | null {
  const total = quest.steps.length;
  if (total === 0) return null;
  const done = quest.steps.filter((s) => s.doneAt !== null).length;
  return { current: Math.min(done + 1, total), total };
}

/** Nombre d'étapes restantes (pour « Plus que 4 étapes ! »). */
export function remainingSteps(quest: Quest): number {
  return quest.steps.filter((s) => s.doneAt === null).length;
}

/**
 * Change le statut d'une quête (ranger, mettre de côté, archiver, refaire…).
 * - Refaire une quête terminée (done → reserve) remet ses étapes à zéro et vide completedAt.
 * - Pour passer en `active`, utiliser activateQuest (qui garantit une seule quête active).
 * - Pour passer en `done`, utiliser applyStepValidation ou finishQuestWithoutSteps.
 */
export function changeStatus(quest: Quest, to: QuestStatus): Result<Quest, QuestRefusal> {
  if (to === 'active') return refuse('use_activate');
  if (to === 'done') return refuse('use_completion');
  if (!canTransition(quest.status, to)) return refuse('transition_not_allowed');

  if (quest.status === 'done' && to === 'reserve') {
    return ok({
      ...quest,
      status: 'reserve',
      completedAt: null,
      steps: quest.steps.map((s) => ({ ...s, doneAt: null })),
    });
  }
  return ok({ ...quest, status: to });
}

/**
 * Rend une quête active. L'ancienne quête active repart en réserve,
 * sans perdre ses micro-étapes déjà faites.
 */
export function activateQuest(
  quests: readonly Quest[],
  questId: string,
): Result<Quest[], QuestRefusal> {
  const target = quests.find((q) => q.id === questId);
  if (!target) return refuse('quest_not_found');
  if (target.status === 'active') return ok([...quests]);
  if (!canTransition(target.status, 'active')) return refuse('transition_not_allowed');

  return ok(
    quests.map((q) => {
      if (q.id === questId) return { ...q, status: 'active' as const };
      if (q.status === 'active') return { ...q, status: 'reserve' as const };
      return q;
    }),
  );
}

/**
 * Coche une micro-étape de la quête active.
 * Si c'était la dernière, la quête passe en `done` (questCompleted = true).
 * Une étape déjà faite est refusée (on ne décoche pas, on ne valide pas deux fois).
 */
export function applyStepValidation(
  quest: Quest,
  stepId: string,
  now: Date,
): Result<{ quest: Quest; questCompleted: boolean }, QuestRefusal> {
  if (quest.status !== 'active') return refuse('quest_not_active');
  const step = quest.steps.find((s) => s.id === stepId);
  if (!step) return refuse('step_not_found');
  if (step.doneAt !== null) return refuse('step_already_done');

  const at = now.toISOString();
  const steps = quest.steps.map((s) => (s.id === stepId ? { ...s, doneAt: at } : s));
  const questCompleted = steps.every((s) => s.doneAt !== null);

  return ok({
    quest: questCompleted
      ? { ...quest, steps, status: 'done', completedAt: at }
      : { ...quest, steps },
    questCompleted,
  });
}

/**
 * « Terminer cette quête » pour une quête active sans micro-étape restante :
 * une quête sans étapes, ou dont l'étape restante a été supprimée en la modifiant.
 */
export function finishQuestWithoutSteps(quest: Quest, now: Date): Result<Quest, QuestRefusal> {
  if (quest.status !== 'active') return refuse('quest_not_active');
  if (remainingSteps(quest) > 0) return refuse('quest_has_steps');
  return ok({ ...quest, status: 'done', completedAt: now.toISOString() });
}
