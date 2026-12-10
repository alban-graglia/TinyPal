/**
 * Récompenses immédiates : son + vibration + effet visuel, selon ce qui vient de se passer.
 * Respecte les réglages (sons, volume, vibrations) ; les animations réduites sont gérées par les effets.
 * Tout échoue en silence : une récompense manquée ne bloque jamais rien.
 */
import type { Settings } from '../core/models';
import type { HapticId, Haptics } from '../services/haptics';
import type { SoundId, SoundPlayer } from '../services/sounds';
import type { EffectKind } from '../ui/effects/particles';

export type RewardKind = 'capture' | 'step' | 'critical' | 'questDone' | 'levelUp';

export const REWARDS: Readonly<Record<RewardKind, { sound: SoundId; haptic: HapticId; effect: EffectKind }>> = {
  capture: { sound: 'capture', haptic: 'tap', effect: 'sparkle' },
  step: { sound: 'step-complete', haptic: 'validate', effect: 'sparkle' },
  critical: { sound: 'critical', haptic: 'celebrate', effect: 'critical' },
  questDone: { sound: 'quest-complete', haptic: 'celebrate', effect: 'confetti' },
  levelUp: { sound: 'level-up', haptic: 'celebrate', effect: 'critical' },
};

/** Écart entre deux récompenses enchaînées (ex. quête terminée puis niveau atteint). */
export const CHAIN_DELAY_MS = 700;

/** Récompenses d'une micro-étape validée, dans l'ordre. */
export function rewardsForStep(r: {
  questCompleted: boolean;
  critical: boolean;
  levelReached: number | null;
}): RewardKind[] {
  const levelUp: RewardKind[] = r.levelReached !== null ? ['levelUp'] : [];
  if (r.questCompleted) return ['questDone', ...levelUp];
  return [r.critical ? 'critical' : 'step', ...levelUp];
}

/** Récompenses de « Terminer cette quête ». */
export function rewardsForFinish(levelReached: number | null): RewardKind[] {
  return levelReached !== null ? ['questDone', 'levelUp'] : ['questDone'];
}

export type Origin = { x: number; y: number } | null;

export interface FeedbackDeps {
  sounds: Pick<SoundPlayer, 'play' | 'unlock'>;
  haptics: Pick<Haptics, 'play'>;
  effect: (kind: EffectKind, origin: Origin) => void;
  settings: () => Pick<Settings, 'soundOn' | 'volume' | 'hapticsOn'>;
  schedule?: (run: () => void, ms: number) => void;
}

export function createFeedback(deps: FeedbackDeps) {
  const schedule = deps.schedule ?? ((run, ms) => setTimeout(run, ms));

  function playOne(kind: RewardKind, origin: Origin) {
    const reward = REWARDS[kind];
    const settings = deps.settings();
    if (settings.soundOn) deps.sounds.play(reward.sound, settings.volume);
    if (settings.hapticsOn) deps.haptics.play(reward.haptic);
    deps.effect(reward.effect, origin);
  }

  return {
    /** Joue les récompenses à la suite, la première tout de suite. */
    celebrate(kinds: readonly RewardKind[], origin: Origin = null): void {
      kinds.forEach((kind, i) => {
        try {
          if (i === 0) playOne(kind, origin);
          else schedule(() => playOne(kind, origin), i * CHAIN_DELAY_MS);
        } catch {
          // Récompense manquée : on continue.
        }
      });
    },

    /** Aperçu dans les réglages après un changement de volume (même si le son vient d'être coupé, rien ne sort). */
    previewSound(): void {
      const settings = deps.settings();
      if (settings.soundOn) deps.sounds.play('step-complete', settings.volume);
    },

    unlockAudio(): void {
      deps.sounds.unlock();
    },
  };
}

/** Centre de l'élément qui vient d'être touché (bouton), pour faire partir les étincelles de là. */
export function focusOrigin(): Origin {
  if (typeof document === 'undefined') return null;
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export type Feedback = ReturnType<typeof createFeedback>;
