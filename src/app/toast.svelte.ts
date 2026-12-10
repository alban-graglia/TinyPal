/**
 * Messages temporaires (« toasts ») : courts, neutres, ils disparaissent seuls.
 * Ils survivent à un changement d'écran (ex. retour à l'accueil après une sélection).
 */

export interface ToastMessage {
  id: number;
  text: string;
  /** Bouton facultatif (ex. « Annuler » après un archivage). */
  action?: { label: string; run: () => void | Promise<void> };
}

export const toastState = $state<{ current: ToastMessage | null }>({ current: null });

let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Affiche un message pendant `duration` ms (environ 3 s par défaut, 5 s s'il y a un bouton). */
export function showToast(
  text: string,
  options: { action?: ToastMessage['action']; duration?: number } = {},
): void {
  clearTimeout(timer);
  const message: ToastMessage = { id: nextId++, text, action: options.action };
  toastState.current = message;
  const duration = options.duration ?? (options.action ? 5000 : 3000);
  timer = setTimeout(() => {
    if (toastState.current?.id === message.id) toastState.current = null;
  }, duration);
}

export function hideToast(): void {
  clearTimeout(timer);
  toastState.current = null;
}
