/** L'idée est en attente, transformée en quête, ou archivée. */
export type BrainDumpState = 'inbox' | 'converted' | 'archived';

/** Idée capturée dans le vide-cerveau. */
export interface BrainDump {
  /** Identifiant unique de l'idée. */
  id: string;
  /** Ce qui a été noté, de 1 à 500 caractères. */
  text: string;
  /** Moment de la capture (date ISO). */
  createdAt: string;
  /** État actuel. */
  state: BrainDumpState;
  /** Quête créée à partir de cette idée, ou null. */
  questId: string | null;
}
