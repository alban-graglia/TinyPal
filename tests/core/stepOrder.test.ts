import { describe, expect, it } from 'vitest';
import { doneStepsFirst, firstMovableIndex, moveStep } from '../../src/core/rules';

/** Étapes nommées a, b, c… ; une majuscule = étape faite. */
const steps = (names: string) => [...names].map((n) => ({ name: n.toLowerCase(), done: n !== n.toLowerCase() }));
const names = (list: { name: string; done: boolean }[]) =>
  list.map((s) => (s.done ? s.name.toUpperCase() : s.name)).join('');

describe('déplacer une micro-étape', () => {
  it('vers le bas et vers le haut, les autres se décalent', () => {
    expect(names(moveStep(steps('abcd'), 0, 2))).toBe('bcad');
    expect(names(moveStep(steps('abcd'), 3, 1))).toBe('adbc');
  });

  it('même place, ou place hors de la liste : rien ne change ou on s’arrête au bout', () => {
    expect(names(moveStep(steps('abc'), 1, 1))).toBe('abc');
    expect(names(moveStep(steps('abc'), 0, 99))).toBe('bca');
    expect(names(moveStep(steps('abc'), 2, -5))).toBe('cab');
    expect(names(moveStep(steps('abc'), 7, 0))).toBe('abc');
  });

  it('une étape faite ne bouge pas', () => {
    expect(names(moveStep(steps('ABcd'), 0, 3))).toBe('ABcd');
  });

  it('une étape à faire ne remonte jamais au-dessus des étapes faites', () => {
    expect(names(moveStep(steps('ABcd'), 3, 0))).toBe('ABdc');
    expect(names(moveStep(steps('ABcd'), 3, 2))).toBe('ABdc');
  });

  it('ne modifie pas la liste donnée', () => {
    const list = steps('abc');
    moveStep(list, 0, 2);
    expect(names(list)).toBe('abc');
  });
});

describe('rangement des étapes faites', () => {
  it('les étapes faites passent en haut, chaque groupe garde son ordre', () => {
    expect(names(doneStepsFirst(steps('aBcD')))).toBe('BDac');
  });

  it('première place permise pour une étape à faire', () => {
    expect(firstMovableIndex(steps('ABc'))).toBe(2);
    expect(firstMovableIndex(steps('abc'))).toBe(0);
    expect(firstMovableIndex(steps('AB'))).toBe(2);
  });
});
