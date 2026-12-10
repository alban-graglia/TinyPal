import type { Quest } from '../../core/models';
import type { TinyPalDb } from '../db';
import { actionContext, type ActionDeps } from './context';
import * as ideas from './ideas';
import * as quests from './quests';

export type { ActionDeps } from './context';
export type { XpGain } from './progress';
export type {
  QuestActionRefusal,
  QuestInput,
  QuestChanges,
  StepValidationOutcome,
} from './quests';
export type { IdeaActionRefusal } from './ideas';

/**
 * Toutes les actions de l'appli, liées à une base.
 * Chaque action est une transaction « tout ou rien » et renvoie un Result (jamais d'exception pour un refus).
 */
export function createActions(db: TinyPalDb, deps: Partial<ActionDeps> = {}) {
  const ctx = actionContext(db, deps);
  return {
    createQuest: (input: quests.QuestInput, startNow: boolean) => quests.createQuest(ctx, input, startNow),
    updateQuest: (questId: string, changes: quests.QuestChanges) => quests.updateQuest(ctx, questId, changes),
    startQuest: (questId: string) => quests.startQuest(ctx, questId),
    setQuestStatus: (questId: string, to: Parameters<typeof quests.setQuestStatus>[2]) =>
      quests.setQuestStatus(ctx, questId, to),
    undoArchiveQuest: (before: Quest) => quests.undoArchiveQuest(ctx, before),
    deleteQuestForGood: (questId: string) => quests.deleteQuestForGood(ctx, questId),
    validateStep: (questId: string, stepId: string) => quests.validateStep(ctx, questId, stepId),
    finishQuest: (questId: string) => quests.finishQuest(ctx, questId),

    captureIdea: (text: string) => ideas.captureIdea(ctx, text),
    updateIdeaText: (ideaId: string, text: string) => ideas.updateIdeaText(ctx, ideaId, text),
    setIdeaArchived: (ideaId: string, archived: boolean) => ideas.setIdeaArchived(ctx, ideaId, archived),
    deleteIdeaForGood: (ideaId: string) => ideas.deleteIdeaForGood(ctx, ideaId),
  };
}

export type Actions = ReturnType<typeof createActions>;
