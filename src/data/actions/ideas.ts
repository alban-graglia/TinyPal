import { captureBrainDump, dayKey } from '../../core/gamification';
import type { BrainDump } from '../../core/models';
import { cleanBrainDumpText, ok, refuse, type Result, type TextRefusal } from '../../core/rules';
import { inTransaction, type ActionContext } from './context';
import { recordEvents, type XpGain } from './progress';

export type IdeaActionRefusal =
  | `text_${TextRefusal}`
  | 'idea_not_found'
  | 'idea_not_archived';

/** Note une idée dans le vide-cerveau : +5 XP, sauf au-delà de 10 captures récompensées aujourd'hui. */
export function captureIdea(
  ctx: ActionContext,
  text: string,
): Promise<Result<XpGain & { idea: BrainDump }, IdeaActionRefusal>> {
  const cleaned = cleanBrainDumpText(text);
  if (!cleaned.ok) return Promise.resolve(refuse(`text_${cleaned.reason}`));

  return inTransaction(ctx, async () => {
    const now = ctx.now();
    const idea: BrainDump = {
      id: ctx.newId(),
      text: cleaned.value,
      createdAt: now.toISOString(),
      state: 'inbox',
      questId: null,
    };
    await ctx.repos.brainDumps.put(idea);
    const today = await ctx.repos.events.getByDay(dayKey(now));
    const event = captureBrainDump({ brainDumpId: idea.id }, today, { now, newId: ctx.newId });
    const gain = await recordEvents(ctx, [event]);
    return ok({ ...gain, idea });
  });
}

/** « Modifier le texte » d'une idée (tiroir). */
export function updateIdeaText(
  ctx: ActionContext,
  ideaId: string,
  text: string,
): Promise<Result<BrainDump, IdeaActionRefusal>> {
  const cleaned = cleanBrainDumpText(text);
  if (!cleaned.ok) return Promise.resolve(refuse(`text_${cleaned.reason}`));
  return inTransaction(ctx, async () => {
    const idea = await ctx.repos.brainDumps.get(ideaId);
    if (!idea) return refuse('idea_not_found');
    const next = { ...idea, text: cleaned.value };
    await ctx.repos.brainDumps.put(next);
    return ok(next);
  });
}

/**
 * Archive une idée, ou la sort des archives.
 * Sortie des archives : elle redevient « transformée » si elle avait donné une quête, sinon « en attente ».
 */
export function setIdeaArchived(
  ctx: ActionContext,
  ideaId: string,
  archived: boolean,
): Promise<Result<BrainDump, IdeaActionRefusal>> {
  return inTransaction(ctx, async () => {
    const idea = await ctx.repos.brainDumps.get(ideaId);
    if (!idea) return refuse('idea_not_found');
    const state = archived ? 'archived' : idea.questId ? 'converted' : 'inbox';
    const next = { ...idea, state } as const;
    await ctx.repos.brainDumps.put(next);
    return ok(next);
  });
}

/** Suppression définitive, seulement pour une idée archivée. L'XP gagnée reste acquise. */
export function deleteIdeaForGood(
  ctx: ActionContext,
  ideaId: string,
): Promise<Result<null, IdeaActionRefusal>> {
  return inTransaction(ctx, async () => {
    const idea = await ctx.repos.brainDumps.get(ideaId);
    if (!idea) return refuse('idea_not_found');
    if (idea.state !== 'archived') return refuse('idea_not_archived');
    await ctx.repos.brainDumps.delete(ideaId);
    return ok(null);
  });
}
