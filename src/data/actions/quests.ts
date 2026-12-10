import { completeQuest, validateStep as stepEvent } from '../../core/gamification';
import type { DurationMin, Energy, GameEvent, Quest, QuestStatus, Step } from '../../core/models';
import {
  MAX_STEPS,
  activateQuest,
  applyStepValidation,
  changeStatus,
  cleanQuestTitle,
  cleanStepText,
  finishQuestWithoutSteps,
  ok,
  refuse,
  remainingSteps,
  type QuestRefusal,
  type Result,
  type TextRefusal,
} from '../../core/rules';
import { inTransaction, type ActionContext } from './context';
import { recordEvents, type XpGain } from './progress';

export type QuestActionRefusal =
  | QuestRefusal
  | `title_${TextRefusal}`
  | 'step_too_long'
  | 'too_many_steps'
  | 'quest_not_editable'
  | 'quest_not_archived'
  | 'idea_not_found';

// ---------------------------------------------------------------------------
// Création et modification

export interface QuestInput {
  title: string;
  energy?: Energy;
  durationMin?: DurationMin | null;
  /** Textes des micro-étapes. Les lignes vides sont ignorées. */
  steps?: string[];
  /** Idée du vide-cerveau transformée en quête. */
  sourceBrainDumpId?: string | null;
}

/** Vérifie et nettoie les textes des étapes (lignes vides ignorées, 10 au maximum). */
function cleanSteps(texts: readonly string[]): Result<string[], QuestActionRefusal> {
  const cleaned: string[] = [];
  for (const text of texts) {
    if (text.trim() === '') continue;
    const r = cleanStepText(text);
    if (!r.ok) return refuse('step_too_long');
    cleaned.push(r.value);
  }
  if (cleaned.length > MAX_STEPS) return refuse('too_many_steps');
  return ok(cleaned);
}

/**
 * Crée une quête, en réserve ou démarrée tout de suite (« Commencer maintenant »).
 * Si elle vient d'une idée, l'idée passe en « transformée ».
 */
export async function createQuest(
  ctx: ActionContext,
  input: QuestInput,
  startNow: boolean,
): Promise<Result<{ quest: Quest; previousActiveId: string | null }, QuestActionRefusal>> {
  const title = cleanQuestTitle(input.title);
  if (!title.ok) return refuse(`title_${title.reason}`);
  const steps = cleanSteps(input.steps ?? []);
  if (!steps.ok) return steps;

  return inTransaction(ctx, async () => {
    const sourceId = input.sourceBrainDumpId ?? null;
    const idea = sourceId ? await ctx.repos.brainDumps.get(sourceId) : null;
    if (sourceId && !idea) return refuse('idea_not_found');

    const quest: Quest = {
      id: ctx.newId(),
      title: title.value,
      energy: input.energy ?? 'normal',
      durationMin: input.durationMin ?? null,
      status: 'reserve',
      steps: steps.value.map((text) => ({ id: ctx.newId(), text, doneAt: null })),
      createdAt: ctx.now().toISOString(),
      completedAt: null,
      sourceBrainDumpId: sourceId,
    };
    await ctx.repos.quests.put(quest);
    if (idea) await ctx.repos.brainDumps.put({ ...idea, state: 'converted', questId: quest.id });

    if (!startNow) return ok({ quest, previousActiveId: null });
    const started = await startQuestInTx(ctx, quest.id);
    if (!started.ok) return started;
    return ok({ quest: { ...quest, status: 'active' }, previousActiveId: started.value.previousActiveId });
  });
}

export interface QuestChanges {
  title?: string;
  energy?: Energy;
  durationMin?: DurationMin | null;
  /**
   * Nouvelle liste d'étapes, dans l'ordre. Une étape existante garde son `id` (et donc son état fait/pas fait) ;
   * une nouvelle étape n'a pas d'`id`. Une étape absente de la liste est supprimée,
   * sans jamais retirer d'XP : son événement reste dans le journal.
   */
  steps?: Array<{ id?: string; text: string }>;
}

/** Modifie une quête en cours, en réserve ou mise de côté. */
export async function updateQuest(
  ctx: ActionContext,
  questId: string,
  changes: QuestChanges,
): Promise<Result<Quest, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const quest = await ctx.repos.quests.get(questId);
    if (!quest) return refuse('quest_not_found');
    if (!['active', 'reserve', 'aside'].includes(quest.status)) return refuse('quest_not_editable');

    const next: Quest = { ...quest };
    if (changes.title !== undefined) {
      const title = cleanQuestTitle(changes.title);
      if (!title.ok) return refuse(`title_${title.reason}`);
      next.title = title.value;
    }
    if (changes.energy !== undefined) next.energy = changes.energy;
    if (changes.durationMin !== undefined) next.durationMin = changes.durationMin;

    if (changes.steps !== undefined) {
      const existing = new Map(quest.steps.map((s) => [s.id, s]));
      const steps: Step[] = [];
      for (const item of changes.steps) {
        if (item.text.trim() === '') continue;
        const text = cleanStepText(item.text);
        if (!text.ok) return refuse('step_too_long');
        const old = item.id ? existing.get(item.id) : undefined;
        steps.push(old ? { ...old, text: text.value } : { id: ctx.newId(), text: text.value, doneAt: null });
      }
      if (steps.length > MAX_STEPS) return refuse('too_many_steps');
      next.steps = steps;
    }

    await ctx.repos.quests.put(next);
    return ok(next);
  });
}

// ---------------------------------------------------------------------------
// Statuts

async function startQuestInTx(
  ctx: ActionContext,
  questId: string,
): Promise<Result<{ previousActiveId: string | null }, QuestActionRefusal>> {
  const quests = await ctx.repos.quests.getAll();
  const previous = quests.find((q) => q.status === 'active' && q.id !== questId);
  const result = activateQuest(quests, questId);
  if (!result.ok) return result;
  const changed = result.value.filter((q) => q.id === questId || q.id === previous?.id);
  await ctx.repos.quests.putMany(changed);
  return ok({ previousActiveId: previous?.id ?? null });
}

/**
 * Commence une quête (tirage, tiroir). L'ancienne quête active repart en réserve :
 * `previousActiveId` permet d'afficher « L'autre quête t'attend en réserve ».
 */
export function startQuest(
  ctx: ActionContext,
  questId: string,
): Promise<Result<{ previousActiveId: string | null }, QuestActionRefusal>> {
  return inTransaction(ctx, () => startQuestInTx(ctx, questId));
}

/** Range, met de côté, archive, désarchive ou refait une quête. */
export function setQuestStatus(
  ctx: ActionContext,
  questId: string,
  to: Exclude<QuestStatus, 'active' | 'done'>,
): Promise<Result<Quest, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const quest = await ctx.repos.quests.get(questId);
    if (!quest) return refuse('quest_not_found');
    const result = changeStatus(quest, to);
    if (!result.ok) return result;
    await ctx.repos.quests.put(result.value);
    return ok(result.value);
  });
}

/**
 * « Annuler » juste après un archivage : remet la quête exactement comme avant
 * (statut, étapes faites, date de fin). Refusé si la quête n'est plus archivée entre-temps.
 */
export function undoArchiveQuest(
  ctx: ActionContext,
  before: Quest,
): Promise<Result<Quest, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const current = await ctx.repos.quests.get(before.id);
    if (!current) return refuse('quest_not_found');
    if (current.status !== 'archived' || before.status === 'active') {
      return refuse('transition_not_allowed');
    }
    await ctx.repos.quests.put(before);
    return ok(before);
  });
}

/** Suppression définitive, seulement pour une quête archivée. L'XP gagnée reste acquise. */
export function deleteQuestForGood(
  ctx: ActionContext,
  questId: string,
): Promise<Result<null, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const quest = await ctx.repos.quests.get(questId);
    if (!quest) return refuse('quest_not_found');
    if (quest.status !== 'archived') return refuse('quest_not_archived');
    await ctx.repos.quests.delete(questId);
    return ok(null);
  });
}

// ---------------------------------------------------------------------------
// Validations (rapportent de l'XP)

export interface StepValidationOutcome extends XpGain {
  quest: Quest;
  /** Coup critique de focus sur cette étape. */
  critical: boolean;
  /** Numéro de l'étape validée (pour « Étape 1 terminée ! »). */
  stepNumber: number;
  /** Étapes restantes (pour « Plus que 4 étapes ! »). */
  remainingSteps: number;
  /** La quête vient d'être terminée (on enchaîne vers l'écran 04). */
  questCompleted: boolean;
}

/**
 * Valide une micro-étape de la quête active.
 * On passe l'identifiant de l'étape affichée : un double tap ne validera jamais l'étape suivante par erreur.
 */
export function validateStep(
  ctx: ActionContext,
  questId: string,
  stepId: string,
): Promise<Result<StepValidationOutcome, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const quest = await ctx.repos.quests.get(questId);
    if (!quest) return refuse('quest_not_found');
    const now = ctx.now();
    const applied = applyStepValidation(quest, stepId, now);
    if (!applied.ok) return applied;

    const step = stepEvent({ questId, stepId }, { now, rng: ctx.rng, newId: ctx.newId });
    const events: GameEvent[] = [step];
    if (applied.value.questCompleted) events.push(completeQuest({ questId }, { now, newId: ctx.newId }));

    await ctx.repos.quests.put(applied.value.quest);
    const gain = await recordEvents(ctx, events);
    return ok({
      ...gain,
      quest: applied.value.quest,
      critical: step.critical,
      stepNumber: quest.steps.findIndex((s) => s.id === stepId) + 1,
      remainingSteps: remainingSteps(applied.value.quest),
      questCompleted: applied.value.questCompleted,
    });
  });
}

/** « Terminer cette quête » : quête active sans micro-étape restante, +100 XP. */
export function finishQuest(
  ctx: ActionContext,
  questId: string,
): Promise<Result<XpGain & { quest: Quest }, QuestActionRefusal>> {
  return inTransaction(ctx, async () => {
    const quest = await ctx.repos.quests.get(questId);
    if (!quest) return refuse('quest_not_found');
    const now = ctx.now();
    const finished = finishQuestWithoutSteps(quest, now);
    if (!finished.ok) return finished;
    await ctx.repos.quests.put(finished.value);
    const gain = await recordEvents(ctx, [completeQuest({ questId }, { now, newId: ctx.newId })]);
    return ok({ ...gain, quest: finished.value });
  });
}
