import { describe, expect, it, vi } from 'vitest';
import { createHaptics, HAPTIC_PATTERNS } from '../../src/services/haptics';

describe('vibrations', () => {
  it('envoie le motif demandé', () => {
    const vibrate = vi.fn(() => true);
    createHaptics(vibrate).play('celebrate');
    expect(vibrate).toHaveBeenCalledWith([30, 70, 45]);
  });

  it('toutes les vibrations sont courtes (moins d’un quart de seconde)', () => {
    for (const pattern of Object.values(HAPTIC_PATTERNS)) {
      expect(pattern.reduce((a, b) => a + b, 0)).toBeLessThan(250);
    }
  });

  it('sans vibration disponible, rien ne plante', () => {
    expect(() => createHaptics(undefined).play('tap')).not.toThrow();
    const broken = () => {
      throw new Error('refusé');
    };
    expect(() => createHaptics(broken).play('validate')).not.toThrow();
  });
});
