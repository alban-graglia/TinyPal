import type { Rng } from '../gamification/context';
import type { Energy, Quest } from '../models';

/** Ordre des énergies : low < normal < high. */
const ENERGY_RANK: Readonly<Record<Energy, number>> = { low: 0, normal: 1, high: 2 };

/** Vrai si une quête demandant `required` convient à l'énergie du moment `available`. */
export function energyFits(required: Energy, available: Energy): boolean {
  return ENERGY_RANK[required] <= ENERGY_RANK[available];
}

/** Quêtes en réserve compatibles avec l'énergie du moment. */
export function drawCandidates(quests: readonly Quest[], energy: Energy): Quest[] {
  return quests.filter((q) => q.status === 'reserve' && energyFits(q.energy, energy));
}

export interface DrawResult {
  /** Quête proposée, ou null s'il n'y a aucune quête compatible. */
  quest: Quest | null;
  /** Nombre de quêtes compatibles (1 → masquer « Repiocher une quête »). */
  candidateCount: number;
}

/**
 * Tirage au sort selon l'énergie (docs/gamification-and-data.md) :
 * 1. quêtes en réserve d'énergie égale ou inférieure ;
 * 2. on exclut la dernière proposée, s'il en reste d'autres ;
 * 3. tirage uniforme ;
 * 4. aucune candidate → quest = null.
 */
export function drawQuest(
  quests: readonly Quest[],
  energy: Energy,
  lastProposedId: string | null,
  rng: Rng,
): DrawResult {
  const candidates = drawCandidates(quests, energy);
  if (candidates.length === 0) return { quest: null, candidateCount: 0 };

  const others = candidates.filter((q) => q.id !== lastProposedId);
  const pool = others.length > 0 ? others : candidates;

  return { quest: pickUniform(pool, rng), candidateCount: candidates.length };
}

/** Choisit un élément au hasard, de façon équitable. Supporte un générateur qui sortirait de [0, 1). */
function pickUniform<T>(items: readonly T[], rng: Rng): T {
  const raw = Math.floor(rng() * items.length);
  const index = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), items.length - 1) : 0;
  return items[index] as T;
}
