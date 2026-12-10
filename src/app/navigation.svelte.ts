/** Navigation simple entre les écrans, sans routeur externe. */

export type ScreenId = 'home' | 'pick' | 'editor' | 'brainDump' | 'drawer' | 'settings';

export const nav = $state<{ screen: ScreenId }>({ screen: 'home' });

export function go(screen: ScreenId): void {
  nav.screen = screen;
  window.scrollTo(0, 0);
}
