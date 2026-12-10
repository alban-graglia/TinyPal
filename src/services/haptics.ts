/**
 * Vibrations (Android Chrome). Échouent toujours en silence :
 * iPhone, ordinateur ou vibrations coupées par le téléphone → rien ne se passe.
 */

export type HapticId = 'tap' | 'validate' | 'celebrate';

/** Durées en millisecondes (vibration, pause, vibration…). */
export const HAPTIC_PATTERNS: Readonly<Record<HapticId, readonly number[]>> = {
  tap: [10],
  validate: [25],
  celebrate: [30, 70, 45],
};

type Vibrate = (pattern: number[]) => boolean;

function defaultVibrate(): Vibrate | undefined {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return undefined;
  return (pattern) => navigator.vibrate(pattern);
}

/** `vibrate` est remplaçable pour les tests. */
export function createHaptics(vibrate: Vibrate | undefined = defaultVibrate()) {
  return {
    play(id: HapticId): void {
      try {
        vibrate?.([...HAPTIC_PATTERNS[id]]);
      } catch {
        // Vibration indisponible : rien à faire.
      }
    },
  };
}

export type Haptics = ReturnType<typeof createHaptics>;
