/**
 * Navigation simple entre les écrans, sans routeur externe.
 * - Utilise l'historique du navigateur : le bouton « retour » d'Android revient à l'écran précédent.
 * - Un écran peut poser une « garde » (ex. l'éditeur : « Garder cette quête en brouillon ? »)
 *   qui retient la navigation le temps de demander.
 */

export type ScreenId = 'home' | 'pick' | 'editor' | 'brainDump' | 'drawer' | 'settings';

/** Paramètres de l'éditeur de quête. */
export interface EditorParams {
  /** Idée du vide-cerveau à transformer en quête (titre prérempli). */
  ideaId?: string;
  /** Quête existante à modifier (depuis le tiroir). */
  questId?: string;
}

export const nav = $state<{ screen: ScreenId; previous: ScreenId; editor: EditorParams }>({
  screen: 'home',
  previous: 'home',
  editor: {},
});

/**
 * Garde : appelée avant de quitter l'écran. Renvoie true pour laisser partir,
 * ou false pour retenir la navigation ; dans ce cas, elle appelle `proceed()` plus tard pour partir.
 */
export type LeaveGuard = (proceed: () => void) => boolean;

let guard: LeaveGuard | null = null;
const hasWindow = typeof window !== 'undefined';

/** Pose une garde ; renvoie la fonction qui la retire. */
export function setLeaveGuard(g: LeaveGuard): () => void {
  guard = g;
  return () => {
    if (guard === g) guard = null;
  };
}

function apply(screen: ScreenId, editor: EditorParams | undefined, pushHistory: boolean): void {
  guard = null;
  nav.previous = nav.screen;
  nav.screen = screen;
  nav.editor = screen === 'editor' ? (editor ?? {}) : {};
  if (hasWindow) {
    if (pushHistory) history.pushState({ screen }, '');
    window.scrollTo(0, 0);
  }
}

/** Va vers un écran (en passant par la garde éventuelle de l'écran actuel). */
export function go(screen: ScreenId, editor?: EditorParams): void {
  if (screen === nav.screen && screen !== 'editor') return;
  const proceed = () => apply(screen, editor, true);
  if (guard && !guard(proceed)) return;
  proceed();
}

/** Revient à l'écran précédent (comme le bouton retour). */
export function goBack(): void {
  go(nav.previous === nav.screen ? 'home' : nav.previous);
}

if (hasWindow) {
  history.replaceState({ screen: 'home' }, '');
  window.addEventListener('popstate', (event) => {
    const target: ScreenId = (event.state as { screen?: ScreenId } | null)?.screen ?? 'home';
    const proceed = () => apply(target, undefined, false);
    if (guard && !guard(proceed)) {
      // On reste sur l'écran actuel le temps de demander : on remet son entrée dans l'historique.
      history.pushState({ screen: nav.screen }, '');
      return;
    }
    proceed();
  });
}
