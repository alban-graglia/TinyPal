import { levelUp, xpTotalFromEvents } from '../../core/gamification';
import type { GameEvent } from '../../core/models';
import type { ActionContext } from './context';

/** Ce que l'interface affiche après une validation. */
export interface XpGain {
  /** XP gagnée par cette validation (ex. 125 en fin de quête). */
  xpGained: number;
  /** XP totale après la validation. */
  xpTotal: number;
  /** Niveau atteint si un niveau a été franchi, sinon null. */
  levelReached: number | null;
}

/**
 * Écrit les événements dans le journal et ajoute leur XP à la progression.
 * À appeler à l'intérieur d'une transaction.
 */
export async function recordEvents(ctx: ActionContext, events: GameEvent[]): Promise<XpGain> {
  await ctx.repos.events.addMany(events);
  const before = (await ctx.repos.progress.get()).xpTotal;
  const xpGained = xpTotalFromEvents(events);
  const xpTotal = before + xpGained;
  await ctx.repos.progress.set({ xpTotal });
  return { xpGained, xpTotal, levelReached: levelUp(before, xpTotal) };
}
