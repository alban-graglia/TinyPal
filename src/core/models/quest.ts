import type { Energy } from './energy';

/** Où en est la quête : en cours, en réserve, mise de côté, terminée ou archivée. */
export type QuestStatus = 'active' | 'reserve' | 'aside' | 'done' | 'archived';

/** Durées estimées possibles, en minutes. */
export type DurationMin = 5 | 10 | 25;

/** Micro-étape d'une quête. */
export interface Step {
  /** Identifiant unique de l'étape. */
  id: string;
  /** Ce qu'il faut faire, en quelques mots. */
  text: string;
  /** Moment de la validation (date ISO), ou null si l'étape reste à faire. */
  doneAt: string | null;
}

/** Quête. */
export interface Quest {
  /** Identifiant unique de la quête. */
  id: string;
  /** Titre affiché, de 1 à 80 caractères. */
  title: string;
  /** Énergie demandée (« normal » par défaut à la création). */
  energy: Energy;
  /** Durée estimée, ou null si aucune n'est donnée. */
  durationMin: DurationMin | null;
  /** Statut actuel. */
  status: QuestStatus;
  /** Micro-étapes, éventuellement aucune, 10 au maximum en V0. */
  steps: Step[];
  /** Moment de la création (date ISO). */
  createdAt: string;
  /** Moment où la quête a été terminée (date ISO), ou null. Vidé quand on la refait. */
  completedAt: string | null;
  /** Idée du vide-cerveau d'où vient la quête, ou null. */
  sourceBrainDumpId: string | null;
}
