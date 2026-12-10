import { describe, expect, it } from 'vitest';

// Test bidon de l'étape 0 : vérifie seulement que Vitest tourne.
describe('installation', () => {
  it('Vitest fonctionne', () => {
    expect(1 + 1).toBe(2);
  });
});
