import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/models';

describe('réglages par défaut', () => {
  it('correspondent à la doc', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      companion: 'raccoon',
      soundOn: true,
      volume: 0.3,
      hapticsOn: true,
      reducedMotion: 'auto',
      onboardingDone: false,
      stepsTipSeen: false,
    });
  });

  it('ne peuvent pas être modifiés par erreur', () => {
    expect(Object.isFrozen(DEFAULT_SETTINGS)).toBe(true);
  });
});
