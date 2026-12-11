import { ok, refuse, type Result } from './result';

/** Limites des textes et listes (docs/gamification-and-data.md). */
export const QUEST_TITLE_MAX = 80;
export const STEP_TEXT_MAX = 120;
export const BRAINDUMP_TEXT_MAX = 500;
export const MAX_STEPS = 10;

export type TextRefusal = 'empty' | 'too_long';

/**
 * Longueur « humaine » d'un texte : un emoji compte pour 1, pas pour 2.
 */
export function textLength(text: string): number {
  return [...text].length;
}

/** Retire les espaces autour, puis vérifie la longueur (de 1 à max). Renvoie le texte nettoyé. */
function cleanText(text: string, max: number): Result<string, TextRefusal> {
  const cleaned = text.trim();
  if (cleaned.length === 0) return refuse('empty');
  if (textLength(cleaned) > max) return refuse('too_long');
  return ok(cleaned);
}

/** Titre de quête : de 1 à 80 caractères, espaces autour retirés. */
export const cleanQuestTitle = (text: string) => cleanText(text, QUEST_TITLE_MAX);

/** Texte de micro-étape : de 1 à 120 caractères, espaces autour retirés. */
export const cleanStepText = (text: string) => cleanText(text, STEP_TEXT_MAX);

/** Idée du vide-cerveau : de 1 à 500 caractères, espaces autour retirés. */
export const cleanBrainDumpText = (text: string) => cleanText(text, BRAINDUMP_TEXT_MAX);

/**
 * Titre proposé quand une idée du vide-cerveau devient une quête.
 * Le titre tient sur une ligne : les sauts de ligne (et les espaces en trop) deviennent un seul espace,
 * puis le texte est coupé à la longueur maximale d'un titre.
 */
export function questTitleFromIdea(text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return [...oneLine].slice(0, QUEST_TITLE_MAX).join('').trimEnd();
}
