import { describe, expect, it } from 'vitest';
import { levelFromXp, xpInLevel } from '../../src/core/gamification';

describe('niveaux', () => {
  it('commence au niveau 0 avec 0 XP', () => {
    expect(levelFromXp(0)).toBe(0);
    expect(xpInLevel(0)).toBe(0);
  });

  it('reste au niveau 0 jusqu’à 999 XP', () => {
    expect(levelFromXp(999)).toBe(0);
    expect(xpInLevel(999)).toBe(999);
  });

  it('passe au niveau 1 à 1000 XP, barre repartie de zéro', () => {
    expect(levelFromXp(1000)).toBe(1);
    expect(xpInLevel(1000)).toBe(0);
  });

  it('exemple de la maquette : 4750 XP = Niv. 4, 750/1000', () => {
    expect(levelFromXp(4750)).toBe(4);
    expect(xpInLevel(4750)).toBe(750);
  });

  it('ne baisse jamais quand l’XP augmente', () => {
    let previous = 0;
    for (let xp = 0; xp <= 5000; xp += 25) {
      const level = levelFromXp(xp);
      expect(level).toBeGreaterThanOrEqual(previous);
      previous = level;
    }
  });

  it('traite une valeur invalide comme 0 XP, sans planter', () => {
    for (const bad of [-50, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(levelFromXp(bad)).toBe(0);
      expect(xpInLevel(bad)).toBe(0);
    }
  });
});
