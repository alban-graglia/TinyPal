/** Règles d'XP validées (docs/gamification-and-data.md). Ne pas modifier sans accord. */

/** XP d'une micro-étape validée. */
export const STEP_XP = 25;

/** Chance de coup critique de focus à chaque micro-étape : 1 sur 8. */
export const CRITICAL_CHANCE = 1 / 8;

/** Le coup critique double l'XP de l'étape (jamais le bonus de quête). */
export const CRITICAL_MULTIPLIER = 2;

/** Bonus de quête terminée, en plus de l'XP des étapes. */
export const QUEST_BONUS_XP = 100;

/** XP d'une idée capturée dans le vide-cerveau. */
export const BRAINDUMP_XP = 5;

/** Nombre maximum de captures récompensées par jour de référence. */
export const BRAINDUMP_DAILY_CAP = 10;
