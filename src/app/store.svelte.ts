/**
 * État global de l'appli : les données lues dans la base, et les actions.
 * Après chaque action, on relit la base : les écrans affichent toujours ce qui est enregistré.
 * Aucune règle de jeu ici : tout passe par core/ (calculs) et data/actions (écritures).
 */
import { questsDoneToday, type Rng } from '../core/gamification';
import {
  DEFAULT_SETTINGS,
  type CompanionId,
  type Energy,
  type GameEvent,
  type Quest,
  type Settings,
} from '../core/models';
import { drawQuest, type DrawResult, type Result } from '../core/rules';
import {
  createActions,
  type Actions,
  type QuestActionRefusal,
  type QuestInput,
  type StepValidationOutcome,
  type XpGain,
} from '../data/actions';
import { getDb, type TinyPalDb } from '../data/db';
import { repositories, type Repositories } from '../data/repositories';
import { applyReducedMotion } from '../ui/theme';

export class AppStore {
  readonly actions: Actions;
  readonly repos: Repositories;

  ready = $state(false);
  quests = $state<Quest[]>([]);
  events = $state<GameEvent[]>([]);
  xpTotal = $state(0);
  settings = $state<Settings>({ ...DEFAULT_SETTINGS });

  activeQuest = $derived(this.quests.find((q) => q.status === 'active'));
  reserveCount = $derived(this.quests.filter((q) => q.status === 'reserve').length);
  companion = $derived<CompanionId>(this.settings.companion);

  /** Hasard du tirage (remplaçable dans les tests). */
  private readonly rng: Rng;

  constructor(db: TinyPalDb, rng: Rng = Math.random) {
    this.rng = rng;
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
    const [quests, events, progress, settings] = await Promise.all([
      this.repos.quests.getAll(),
      this.repos.events.getAll(),
      this.repos.progress.get(),
      this.repos.settings.get(),
    ]);
    this.quests = quests;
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

  async updateSettings(changes: Partial<Settings>): Promise<void> {
    await this.repos.settings.update(changes);
    await this.refresh();
  }
}

/** L'état partagé par toute l'appli. */
export const store = new AppStore(getDb());
