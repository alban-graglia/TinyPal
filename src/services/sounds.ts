/**
 * Sons de TinyPal, fabriqués par le code (Web Audio) en attendant de vrais fichiers.
 * Courts (moins d'une seconde), doux, jamais stridents. Échouent toujours en silence.
 *
 * Pour remplacer un son par un fichier plus tard : garder le même identifiant,
 * et faire lire /sounds/<id>.ogg par `play` à la place de la recette.
 */

export type SoundId = 'capture' | 'step-complete' | 'critical' | 'quest-complete' | 'level-up';

/** Une note : fréquence (Hz), départ et durée (secondes), forme d'onde, force (0 à 1). */
export interface Note {
  freq: number;
  start: number;
  duration: number;
  wave: 'sine' | 'triangle';
  gain: number;
}

// Notes utilisées (Hz).
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const B5 = 987.77;
const C6 = 1046.5;
const E6 = 1318.51;
const G6 = 1567.98;
const G4 = 392;
const C4 = 261.63;

const note = (freq: number, start: number, duration: number, gain: number, wave: Note['wave'] = 'sine'): Note => ({
  freq,
  start,
  duration,
  wave,
  gain,
});

export const SOUND_RECIPES: Readonly<Record<SoundId, readonly Note[]>> = {
  // Idée notée : très discret, presque imperceptible.
  capture: [note(G5, 0, 0.09, 0.25)],
  // Micro-étape : court, net, satisfaisant (deux notes qui montent).
  'step-complete': [note(E5, 0, 0.1, 0.55, 'triangle'), note(B5, 0.07, 0.16, 0.5, 'triangle')],
  // Coup critique : plus brillant et plus aigu.
  critical: [
    note(G5, 0, 0.1, 0.45, 'triangle'),
    note(C6, 0.06, 0.12, 0.45, 'triangle'),
    note(E6, 0.12, 0.14, 0.4),
    note(G6, 0.18, 0.3, 0.35),
  ],
  // Quête terminée : petite fanfare douce (accord qui s'égrène).
  'quest-complete': [
    note(C5, 0, 0.18, 0.45, 'triangle'),
    note(E5, 0.12, 0.18, 0.45, 'triangle'),
    note(G5, 0.24, 0.18, 0.45, 'triangle'),
    note(C6, 0.36, 0.45, 0.45, 'triangle'),
    note(C4, 0.36, 0.45, 0.25),
  ],
  // Niveau supérieur : montée en trois notes.
  'level-up': [note(G4, 0, 0.16, 0.5, 'triangle'), note(C5, 0.15, 0.16, 0.5, 'triangle'), note(G5, 0.3, 0.4, 0.5, 'triangle')],
};

/** Durée totale d'une recette, en secondes. */
export function soundDuration(id: SoundId): number {
  return Math.max(...SOUND_RECIPES[id].map((n) => n.start + n.duration));
}

type AudioContextClass = typeof AudioContext;

/**
 * Lecteur de sons. `contextClass` est remplaçable pour les tests ;
 * sans Web Audio (vieux navigateur, tests), il ne fait simplement rien.
 */
export function createSoundPlayer(
  contextClass: AudioContextClass | undefined = typeof AudioContext === 'undefined' ? undefined : AudioContext,
) {
  let ctx: AudioContext | null = null;

  function context(): AudioContext | null {
    if (!contextClass) return null;
    try {
      ctx ??= new contextClass();
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  return {
    /** À appeler au premier toucher de l'écran : le navigateur n'autorise le son qu'après un geste. */
    unlock(): void {
      context();
    },

    /** Joue un son au volume donné (0 à 1). Ne lève jamais d'erreur. */
    play(id: SoundId, volume: number): void {
      if (volume <= 0) return;
      const audio = context();
      if (!audio) return;
      try {
        const master = audio.createGain();
        master.gain.value = Math.min(1, volume);
        // Filtre qui adoucit les aigus : jamais strident.
        const soft = audio.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 4000;
        master.connect(soft).connect(audio.destination);

        const t0 = audio.currentTime + 0.01;
        for (const n of SOUND_RECIPES[id]) {
          const osc = audio.createOscillator();
          const env = audio.createGain();
          osc.type = n.wave;
          osc.frequency.value = n.freq;
          const start = t0 + n.start;
          const end = start + n.duration;
          // Attaque très courte puis extinction douce (pas de « clic »).
          env.gain.setValueAtTime(0.0001, start);
          env.gain.exponentialRampToValueAtTime(n.gain, start + 0.012);
          env.gain.exponentialRampToValueAtTime(0.0001, end);
          osc.connect(env).connect(master);
          osc.start(start);
          osc.stop(end + 0.02);
        }
      } catch {
        // Son indisponible : on continue sans bruit.
      }
    },
  };
}

export type SoundPlayer = ReturnType<typeof createSoundPlayer>;
