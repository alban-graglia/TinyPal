/**
 * Les récompenses de l'appli, branchées sur les vrais sons, vibrations, effets et réglages.
 * (La logique est dans feedback.ts, testée avec de faux sons et de fausses vibrations.)
 */
import { createHaptics } from '../services/haptics';
import { createSoundPlayer } from '../services/sounds';
import { playEffect } from '../ui/effects/Effects.svelte';
import { createFeedback } from './feedback';
import { store } from './store.svelte';

export const feedback = createFeedback({
  sounds: createSoundPlayer(),
  haptics: createHaptics(),
  effect: playEffect,
  settings: () => store.settings,
});

/**
 * Le navigateur n'autorise le son qu'après un geste : on prépare l'audio au premier toucher.
 * À appeler une fois au démarrage.
 */
export function prepareAudioOnFirstTouch(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('pointerdown', () => feedback.unlockAudio(), { once: true, capture: true });
}
