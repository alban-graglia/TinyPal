import type {
  BrainDumpCapturedEvent,
  GameEvent,
  QuestDoneEvent,
  StepDoneEvent,
} from '../models';
import type { EventContext, RandomEventContext } from './context';
import { dayKey } from './dayKey';
import {
  BRAINDUMP_DAILY_CAP,
  BRAINDUMP_XP,
  CRITICAL_CHANCE,
  CRITICAL_MULTIPLIER,
  QUEST_BONUS_XP,
  STEP_XP,
} from './rules';

/**
 * Fabrique les événements du journal. Ces fonctions calculent l'XP gagnée
 * mais ne modifient ni les quêtes ni la base : c'est le rôle des couches suivantes.
 */

/** Tire au sort un coup critique : vrai 1 fois sur 8. */
export function rollCritical(rng: () => number): boolean {
  return rng() < CRITICAL_CHANCE;
}

/** Micro-étape validée : +25 XP, ou +50 XP en cas de coup critique. */
export function validateStep(
  target: { questId: string; stepId: string },
  ctx: RandomEventContext,
): StepDoneEvent {
  const critical = rollCritical(ctx.rng);
  return {
    id: ctx.newId(),
    type: 'step_done',
    at: ctx.now.toISOString(),
    dayKey: dayKey(ctx.now),
    xp: critical ? STEP_XP * CRITICAL_MULTIPLIER : STEP_XP,
    questId: target.questId,
    stepId: target.stepId,
    critical,
  };
}

/** Quête terminée : +100 XP de bonus, jamais doublé. */
export function completeQuest(target: { questId: string }, ctx: EventContext): QuestDoneEvent {
  return {
    id: ctx.newId(),
    type: 'quest_done',
    at: ctx.now.toISOString(),
    dayKey: dayKey(ctx.now),
    xp: QUEST_BONUS_XP,
    questId: target.questId,
  };
}

/**
 * Idée capturée : +5 XP tant que moins de 10 captures ont été récompensées
 * aujourd'hui, sinon 0 XP (la capture est quand même enregistrée).
 */
export function captureBrainDump(
  target: { brainDumpId: string },
  pastEvents: readonly GameEvent[],
  ctx: EventContext,
): BrainDumpCapturedEvent {
  const rewarded = rewardedCapturesToday(pastEvents, ctx.now);
  return {
    id: ctx.newId(),
    type: 'braindump_captured',
    at: ctx.now.toISOString(),
    dayKey: dayKey(ctx.now),
    xp: rewarded < BRAINDUMP_DAILY_CAP ? BRAINDUMP_XP : 0,
    brainDumpId: target.brainDumpId,
  };
}

/** Nombre de captures déjà récompensées (XP > 0) pendant le jour de référence de `now`. */
export function rewardedCapturesToday(events: readonly GameEvent[], now: Date): number {
  const today = dayKey(now);
  return events.filter((e) => e.type === 'braindump_captured' && e.dayKey === today && e.xp > 0)
    .length;
}
