import { describe, expect, it } from 'vitest';
import { createSoundPlayer, SOUND_RECIPES, soundDuration, type SoundId } from '../../src/services/sounds';

const ids = Object.keys(SOUND_RECIPES) as SoundId[];

describe('sons synthétisés', () => {
  it.each(ids)('%s dure moins d’une seconde', (id) => {
    expect(soundDuration(id)).toBeLessThan(1);
  });

  it.each(ids)('%s reste doux : pas d’aigu strident, force raisonnable', (id) => {
    for (const n of SOUND_RECIPES[id]) {
      expect(n.freq).toBeLessThanOrEqual(2000);
      expect(n.gain).toBeLessThanOrEqual(0.6);
    }
  });

  it('l’idée notée est le son le plus discret', () => {
    const loudest = (id: SoundId) => Math.max(...SOUND_RECIPES[id].map((n) => n.gain));
    for (const id of ids.filter((i) => i !== 'capture')) {
      expect(loudest('capture')).toBeLessThan(loudest(id));
    }
  });

  it('le coup critique monte plus haut que l’étape simple', () => {
    const highest = (id: SoundId) => Math.max(...SOUND_RECIPES[id].map((n) => n.freq));
    expect(highest('critical')).toBeGreaterThan(highest('step-complete'));
  });

  it('sans Web Audio, jouer un son ne fait rien et ne plante pas', () => {
    const player = createSoundPlayer(undefined);
    expect(() => {
      player.unlock();
      player.play('critical', 0.3);
    }).not.toThrow();
  });

  it('si Web Audio plante, le son échoue en silence', () => {
    class BrokenContext {
      constructor() {
        throw new Error('pas de carte son');
      }
    }
    const player = createSoundPlayer(BrokenContext as unknown as typeof AudioContext);
    expect(() => player.play('step-complete', 0.3)).not.toThrow();
  });
});
