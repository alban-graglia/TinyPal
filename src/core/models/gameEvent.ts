/**
 * Journal d'événements : chaque validation écrit un événement horodaté
 * qui n'est jamais modifié ensuite.
 * Chaque type d'événement porte exactement les champs qui le concernent.
 */

interface BaseEvent {
  /** Identifiant unique de l'événement. */
  id: string;
  /** Heure exacte de la validation (date ISO). */
  at: string;
  /** Jour de référence AAAA-MM-JJ (règle des 4 h du matin). */
  dayKey: string;
  /** XP réellement gagnée (0 si le plafond du jour est atteint). */
  xp: number;
}

/** Micro-étape validée. */
export interface StepDoneEvent extends BaseEvent {
  type: 'step_done';
  questId: string;
  stepId: string;
  /** true si c'était un coup critique de focus. */
  critical: boolean;
}

/** Quête terminée. */
export interface QuestDoneEvent extends BaseEvent {
  type: 'quest_done';
  questId: string;
}

/** Idée capturée dans le vide-cerveau. */
export interface BrainDumpCapturedEvent extends BaseEvent {
  type: 'braindump_captured';
  brainDumpId: string;
}

export type GameEvent = StepDoneEvent | QuestDoneEvent | BrainDumpCapturedEvent;

export type GameEventType = GameEvent['type'];
