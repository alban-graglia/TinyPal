/**
 * État global de l'appli : les données lues dans la base, et les actions.
 * Après chaque action, on relit la base : les écrans affichent toujours ce qui est enregistré.
 * Aucune règle de jeu ici : tout passe par core/ (calculs) et data/actions (écritures).
 */
import { questsDoneToday, type Rng } from '../core/gamification';
import {
  DEFAULT_SETTINGS,
  type BrainDump,
  type CompanionId,
  type Energy,
  type GameEvent,
  type Quest,
  type QuestStatus,
  type Settings,
} from '../core/models';
import { drawQuest, type DrawResult, type Result } from '../core/rules';
import {
  createActions,
  type Actions,
  type QuestActionRefusal,
  type QuestChanges,
  type QuestInput,
  type StepValidationOutcome,
  type XpGain,
} from '../data/actions';
import { backupFileName, checkBackupJson, exportBackupJson, importBackupJson, resetAllData } from '../data/backup';
import { getDb, type TinyPalDb } from '../data/db';
import { repositories, type Repositories } from '../data/repositories';
import { applyReducedMotion } from '../ui/theme';

export class AppStore {
  readonly actions: Actions;
  readonly repos: Repositories;

  ready = $state(false);
  quests = $state<Quest[]>([]);
  brainDumps = $state<BrainDump[]>([]);
  events = $state<GameEvent[]>([]);
  xpTotal = $state(0);
  settings = $state<Settings>({ ...DEFAULT_SETTINGS });

  activeQuest = $derived(this.quests.find((q) => q.status === 'active'));
  reserveCount = $derived(this.quests.filter((q) => q.status === 'reserve').length);
  companion = $derived<CompanionId>(this.settings.companion);

  /** Hasard du tirage (remplaçable dans les tests). */
  private readonly rng: Rng;
  private readonly db: TinyPalDb;

  constructor(db: TinyPalDb, rng: Rng = Math.random) {
    this.rng = rng;
    this.db = db;
    this.actions = createActions(db, { rng });
    this.repos = repositories(db);
  }

  /**
   * Tirage au sort d'une quête en réserve selon l'énergie (règles dans core/rules/draw).
   * `lastProposedId` : la quête qu'on vient de proposer, à ne pas reproposer tout de suite.
   */
  draw(energy: Energy, lastProposedId: string | null): DrawResult {
    return drawQuest(this.quests, energy, lastProposedId, this.rng);
  }

  /** Lit toute la base (au démarrage et après chaque action). */
  async refresh(): Promise<void> {
    const [quests, brainDumps, events, progress, settings] = await Promise.all([
      this.repos.quests.getAll(),
      this.repos.brainDumps.getAll(),
      this.repos.events.getAll(),
      this.repos.progress.get(),
      this.repos.settings.get(),
    ]);
    this.quests = quests;
    this.brainDumps = brainDumps;
    this.events = events;
    this.xpTotal = progress.xpTotal;
    this.settings = settings;
    applyReducedMotion(settings.reducedMotion);
    this.ready = true;
  }

  /** Compteur du jour (règle des 4 h, calculée dans core). */
  questsDoneToday(now = new Date()): number {
    return questsDoneToday(this.events, now);
  }

  /**
   * Lance une action, puis relit la base.
   * `beforeRefresh` permet à l'écran de préparer la suite (ex. afficher l'écran 04)
   * avant que les nouvelles données n'arrivent, pour éviter un état intermédiaire visible.
   */
  private async run<T, E extends string>(
    action: () => Promise<Result<T, E>>,
    beforeRefresh?: (result: Result<T, E>) => void,
  ): Promise<Result<T, E>> {
    const result = await action();
    beforeRefresh?.(result);
    await this.refresh();
    return result;
  }

  async createQuest(input: QuestInput, startNow: boolean) {
    const result = await this.actions.createQuest(input, startNow);
    // La première quête créée termine l'accueil de première ouverture (écran 01).
    if (result.ok && !this.settings.onboardingDone) {
      await this.repos.settings.update({ onboardingDone: true });
    }
    await this.refresh();
    return result;
  }

  validateStep(
    questId: string,
    stepId: string,
    beforeRefresh?: (result: Result<StepValidationOutcome, QuestActionRefusal>) => void,
  ) {
    return this.run(() => this.actions.validateStep(questId, stepId), beforeRefresh);
  }

  finishQuest(
    questId: string,
    beforeRefresh?: (result: Result<XpGain & { quest: Quest }, QuestActionRefusal>) => void,
  ) {
    return this.run(() => this.actions.finishQuest(questId), beforeRefresh);
  }

  /** Note une idée dans le vide-cerveau (+5 XP tant que le plafond du jour n'est pas atteint). */
  captureIdea(text: string) {
    return this.run(() => this.actions.captureIdea(text));
  }

  setAside(questId: string) {
    return this.run(() => this.actions.setQuestStatus(questId, 'aside'));
  }

  startQuest(questId: string) {
    return this.run(() => this.actions.startQuest(questId));
  }

  // --- Tiroir : quêtes -----------------------------------------------------

  setQuestStatus(questId: string, to: Exclude<QuestStatus, 'active' | 'done'>) {
    return this.run(() => this.actions.setQuestStatus(questId, to));
  }

  /** « Annuler » après un archivage : la quête revient exactement comme avant. */
  undoArchiveQuest(before: Quest) {
    return this.run(() => this.actions.undoArchiveQuest(before));
  }

  updateQuest(questId: string, changes: QuestChanges) {
    return this.run(() => this.actions.updateQuest(questId, changes));
  }

  deleteQuestForGood(questId: string) {
    return this.run(() => this.actions.deleteQuestForGood(questId));
  }

  // --- Tiroir : idées ------------------------------------------------------

  updateIdeaText(ideaId: string, text: string) {
    return this.run(() => this.actions.updateIdeaText(ideaId, text));
  }

  setIdeaArchived(ideaId: string, archived: boolean) {
    return this.run(() => this.actions.setIdeaArchived(ideaId, archived));
  }

  deleteIdeaForGood(ideaId: string) {
    return this.run(() => this.actions.deleteIdeaForGood(ideaId));
  }

  // --- Réglages : sauvegarde et remise à zéro ------------------------------

  /** Contenu et nom du fichier de sauvegarde à télécharger. */
  async exportBackup(now = new Date()): Promise<{ fileName: string; json: string }> {
    return { fileName: backupFileName(now), json: await exportBackupJson(this.db, now) };
  }

  /** Vérifie un fichier avant de demander confirmation (rien n'est écrit). */
  checkBackup(text: string) {
    return checkBackupJson(text);
  }

  /** Remplace toutes les données par celles du fichier (après confirmation). */
  async importBackup(text: string) {
    const result = await importBackupJson(this.db, text);
    await this.refresh();
    return result;
  }

  /** « Tout remettre à zéro » (après la double confirmation). */
  async resetAll(): Promise<void> {
    await resetAllData(this.db);
    await this.refresh();
  }

  async updateSettings(changes: Partial<Settings>): Promise<void> {
    await this.repos.settings.update(changes);
    await this.refresh();
  }
}

/** L'état partagé par toute l'appli. */
export const store = new AppStore(getDb());
