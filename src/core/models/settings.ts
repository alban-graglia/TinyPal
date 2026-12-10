/** Les trois compagnons disponibles. */
export type CompanionId = 'racoon' | 'otter' | 'red-panda';

/** Les cinq humeurs dessinées pour chaque compagnon. */
export type CompanionMood = 'neutral' | 'happy' | 'focused' | 'tired' | 'celebrate';

/** Animations réduites : « auto » suit le téléphone, « on » réduit toujours, « off » jamais. */
export type ReducedMotion = 'auto' | 'on' | 'off';

/** Réglages de l'appli. */
export interface Settings {
  /** Compagnon choisi. */
  companion: CompanionId;
  /** Sons activés ou non. */
  soundOn: boolean;
  /** Volume des sons, de 0 à 1. */
  volume: number;
  /** Vibrations activées ou non. */
  hapticsOn: boolean;
  /** Animations réduites. */
  reducedMotion: ReducedMotion;
  /** L'écran de bienvenue a déjà été passé ou non. */
  onboardingDone: boolean;
  /** Le conseil « Des étapes toutes petites, c'est le secret. » a déjà été affiché (une seule fois pour toujours). */
  stepsTipSeen: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  companion: 'racoon',
  soundOn: true,
  volume: 0.3,
  hapticsOn: true,
  reducedMotion: 'auto',
  onboardingDone: false,
  stepsTipSeen: false,
});
