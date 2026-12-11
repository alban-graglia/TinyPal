/** Les trois compagnons disponibles. */
export type CompanionId = 'raccoon' | 'otter' | 'red-panda';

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
  companion: 'raccoon',
  soundOn: true,
  volume: 0.3,
  hapticsOn: true,
  reducedMotion: 'auto',
  onboardingDone: false,
  stepsTipSeen: false,
});

/**
 * Anciens noms de compagnons, encore présents chez les personnes qui ont utilisé une version précédente
 * (dans la base du téléphone ou dans un fichier de sauvegarde). Ils sont convertis vers le nom actuel.
 * - 1.0.0 : « racoon » (faute d'orthographe), devenu « raccoon » en 1.0.1.
 */
const LEGACY_COMPANION_IDS: Readonly<Record<string, CompanionId>> = { racoon: 'raccoon' };

/** Remplace un ancien nom de compagnon par le nom actuel ; toute autre valeur est rendue telle quelle. */
export function upgradeCompanionId(value: unknown): unknown {
  return typeof value === 'string' && Object.hasOwn(LEGACY_COMPANION_IDS, value)
    ? LEGACY_COMPANION_IDS[value]
    : value;
}
