import './fonts.css';
import './tokens.css';
import './base.css';

import type { ReducedMotion } from '../../core/models';

/**
 * Applique le réglage « Animations réduites » à toute la page.
 * auto : on suit le téléphone (prefers-reduced-motion) ; on : toujours réduites ; off : jamais.
 */
export function applyReducedMotion(setting: ReducedMotion, root?: HTMLElement): void {
  if (!root && typeof document === 'undefined') return; // hors navigateur (tests)
  root ??= document.documentElement;
  root.classList.toggle('motion-reduced', setting === 'on');
  root.classList.toggle('motion-full', setting === 'off');
}
