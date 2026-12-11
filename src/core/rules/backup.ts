import { xpTotalFromEvents } from '../gamification/totals';
import {
  BACKUP_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  type AppData,
  type BackupFile,
  type BrainDump,
  type BrainDumpState,
  type CompanionId,
  type DurationMin,
  type Energy,
  type GameEvent,
  type Quest,
  type QuestStatus,
  type ReducedMotion,
  type Settings,
  type Step,
  upgradeCompanionId,
} from '../models';
import {
  BRAINDUMP_TEXT_MAX,
  MAX_STEPS,
  QUEST_TITLE_MAX,
  STEP_TEXT_MAX,
  textLength,
} from './limits';
import { ok, refuse, type Result } from './result';

/** Fabrique le fichier de sauvegarde à partir des données de l'appli. */
export function createBackup(data: AppData, now: Date): BackupFile {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    quests: data.quests,
    brainDumps: data.brainDumps,
    events: data.events,
    progress: { xpTotal: xpTotalFromEvents(data.events) },
    settings: data.settings,
  };
}

export type BackupRefusal =
  | 'not_an_object'
  | 'unsupported_version'
  | 'invalid_quests'
  | 'invalid_brain_dumps'
  | 'invalid_events'
  | 'invalid_settings'
  | 'several_active_quests'
  | 'duplicate_ids';

export interface ValidatedBackup {
  /** Données propres, prêtes à remplacer les données actuelles. */
  data: AppData;
  /** Vrai si le xpTotal du fichier différait de la somme des événements (corrigé). */
  xpCorrected: boolean;
}

/**
 * Vérifie entièrement un fichier de sauvegarde, sans rien écrire.
 * - Refuse tout fichier mal formé ou d'une version inconnue.
 * - Ne garde que les champs connus (un champ en trop est ignoré).
 * - Réglages manquants : valeurs par défaut. Réglages présents mais invalides : refus.
 * - L'XP totale est recalculée depuis les événements (décision validée).
 */
export function validateBackup(input: unknown): Result<ValidatedBackup, BackupRefusal> {
  if (!isObject(input)) return refuse('not_an_object');
  if (input.schemaVersion !== BACKUP_SCHEMA_VERSION) return refuse('unsupported_version');

  const quests = mapAll(input.quests, parseQuest);
  if (!quests) return refuse('invalid_quests');
  const brainDumps = mapAll(input.brainDumps, parseBrainDump);
  if (!brainDumps) return refuse('invalid_brain_dumps');
  const events = mapAll(input.events, parseEvent);
  if (!events) return refuse('invalid_events');
  const settings = parseSettings(input.settings);
  if (!settings) return refuse('invalid_settings');

  if (quests.filter((q) => q.status === 'active').length > 1) {
    return refuse('several_active_quests');
  }
  const allIds = [
    ...quests.map((q) => `q:${q.id}`),
    ...quests.flatMap((q) => q.steps.map((s) => `s:${s.id}`)),
    ...brainDumps.map((b) => `b:${b.id}`),
    ...events.map((e) => `e:${e.id}`),
  ];
  if (new Set(allIds).size !== allIds.length) return refuse('duplicate_ids');

  const xpTotal = xpTotalFromEvents(events);
  const fileXp = isObject(input.progress) ? input.progress.xpTotal : undefined;

  return ok({
    data: { quests, brainDumps, events, progress: { xpTotal }, settings },
    xpCorrected: fileXp !== xpTotal,
  });
}

// ---------------------------------------------------------------------------
// Vérifications élémentaires

type Obj = Record<string, unknown>;

function isObject(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isId(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function isIsoDate(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0 && !Number.isNaN(Date.parse(v));
}

function isIsoDateOrNull(v: unknown): v is string | null {
  return v === null || isIsoDate(v);
}

function isText(v: unknown, max: number): v is string {
  return typeof v === 'string' && v.trim().length > 0 && textLength(v) <= max;
}

function oneOf<T extends string | number>(values: readonly T[]) {
  return (v: unknown): v is T => values.includes(v as T);
}

const isEnergy = oneOf<Energy>(['low', 'normal', 'high']);
const isQuestStatus = oneOf<QuestStatus>(['active', 'reserve', 'aside', 'done', 'archived']);
const isDuration = oneOf<DurationMin>([5, 10, 25]);
const isBrainDumpState = oneOf<BrainDumpState>(['inbox', 'converted', 'archived']);
const isCompanion = oneOf<CompanionId>(['raccoon', 'otter', 'red-panda']);
const isReducedMotion = oneOf<ReducedMotion>(['auto', 'on', 'off']);
const isDayKey = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isXp = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Applique `parse` à chaque élément ; null si ce n'est pas une liste ou si un élément est invalide. */
function mapAll<T>(v: unknown, parse: (item: unknown) => T | null): T[] | null {
  if (!Array.isArray(v)) return null;
  const out: T[] = [];
  for (const item of v) {
    const parsed = parse(item);
    if (parsed === null) return null;
    out.push(parsed);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Lecture de chaque type (ne garde que les champs connus)

function parseStep(v: unknown): Step | null {
  if (!isObject(v)) return null;
  if (!isId(v.id) || !isText(v.text, STEP_TEXT_MAX) || !isIsoDateOrNull(v.doneAt)) return null;
  return { id: v.id, text: v.text, doneAt: v.doneAt };
}

function parseQuest(v: unknown): Quest | null {
  if (!isObject(v)) return null;
  if (
    !isId(v.id) ||
    !isText(v.title, QUEST_TITLE_MAX) ||
    !isEnergy(v.energy) ||
    !(v.durationMin === null || isDuration(v.durationMin)) ||
    !isQuestStatus(v.status) ||
    !isIsoDate(v.createdAt) ||
    !isIsoDateOrNull(v.completedAt) ||
    !(v.sourceBrainDumpId === null || isId(v.sourceBrainDumpId))
  ) {
    return null;
  }
  if (!Array.isArray(v.steps) || v.steps.length > MAX_STEPS) return null;
  const steps = mapAll(v.steps, parseStep);
  if (!steps) return null;

  return {
    id: v.id,
    title: v.title,
    energy: v.energy,
    durationMin: v.durationMin,
    status: v.status,
    steps,
    createdAt: v.createdAt,
    completedAt: v.completedAt,
    sourceBrainDumpId: v.sourceBrainDumpId,
  };
}

function parseBrainDump(v: unknown): BrainDump | null {
  if (!isObject(v)) return null;
  if (
    !isId(v.id) ||
    !isText(v.text, BRAINDUMP_TEXT_MAX) ||
    !isIsoDate(v.createdAt) ||
    !isBrainDumpState(v.state) ||
    !(v.questId === null || isId(v.questId))
  ) {
    return null;
  }
  return { id: v.id, text: v.text, createdAt: v.createdAt, state: v.state, questId: v.questId };
}

function parseEvent(v: unknown): GameEvent | null {
  if (!isObject(v)) return null;
  if (!isId(v.id) || !isIsoDate(v.at) || !isDayKey(v.dayKey) || !isXp(v.xp)) return null;
  const base = { id: v.id, at: v.at, dayKey: v.dayKey, xp: v.xp };

  switch (v.type) {
    case 'step_done':
      if (!isId(v.questId) || !isId(v.stepId) || typeof v.critical !== 'boolean') return null;
      return { ...base, type: 'step_done', questId: v.questId, stepId: v.stepId, critical: v.critical };
    case 'quest_done':
      if (!isId(v.questId)) return null;
      return { ...base, type: 'quest_done', questId: v.questId };
    case 'braindump_captured':
      if (!isId(v.brainDumpId)) return null;
      return { ...base, type: 'braindump_captured', brainDumpId: v.brainDumpId };
    default:
      return null;
  }
}

/** Réglages : un champ absent prend sa valeur par défaut, un champ invalide fait refuser le fichier. */
function parseSettings(v: unknown): Settings | null {
  if (v === undefined) return { ...DEFAULT_SETTINGS };
  if (!isObject(v)) return null;
  // Sauvegarde d'une version précédente : ancien nom de compagnon converti (ex. « racoon » de la 1.0.0).
  const raw: Obj = { ...v, companion: upgradeCompanionId(v.companion) };

  const pick = <T>(key: keyof Settings, valid: (x: unknown) => x is T): T | null => {
    const value = raw[key];
    if (value === undefined) return DEFAULT_SETTINGS[key] as T;
    return valid(value) ? value : null;
  };
  const isBool = (x: unknown): x is boolean => typeof x === 'boolean';
  const isVolume = (x: unknown): x is number =>
    typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1;

  const settings = {
    companion: pick('companion', isCompanion),
    soundOn: pick('soundOn', isBool),
    volume: pick('volume', isVolume),
    hapticsOn: pick('hapticsOn', isBool),
    reducedMotion: pick('reducedMotion', isReducedMotion),
    onboardingDone: pick('onboardingDone', isBool),
    stepsTipSeen: pick('stepsTipSeen', isBool),
  };
  return Object.values(settings).some((x) => x === null) ? null : (settings as Settings);
}
