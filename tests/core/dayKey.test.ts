import { describe, expect, it } from 'vitest';
import { dayKey } from '../../src/core/gamification';

// Les dates construites avec new Date(année, mois - 1, jour, heure, minute) sont en heure locale.
// Les tests tournent avec l'heure de Paris (voir vite.config.ts).
const local = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m - 1, d, h, min);

describe('fuseau des tests', () => {
  it('tourne bien à l’heure de Paris (sinon les tests de changement d’heure ne valent rien)', () => {
    // 15 janvier : UTC+1 (heure d'hiver), donc décalage de -60 minutes.
    expect(new Date(2026, 0, 15, 12).getTimezoneOffset()).toBe(-60);
    // 15 juillet : UTC+2 (heure d'été).
    expect(new Date(2026, 6, 15, 12).getTimezoneOffset()).toBe(-120);
  });
});

describe('dayKey : jour de référence (règle des 4 h)', () => {
  it('3 h 59 compte pour la veille', () => {
    expect(dayKey(local(2026, 12, 10, 3, 59))).toBe('2026-12-09');
  });

  it('4 h 00 compte pour le jour même', () => {
    expect(dayKey(local(2026, 12, 10, 4, 0))).toBe('2026-12-10');
  });

  it('2 h du matin compte pour la veille', () => {
    expect(dayKey(local(2026, 12, 10, 2, 0))).toBe('2026-12-09');
  });

  it('23 h 59 compte pour le jour même', () => {
    expect(dayKey(local(2026, 12, 10, 23, 59))).toBe('2026-12-10');
  });

  it('début de mois : 1er mars à 1 h compte pour le 28 février', () => {
    expect(dayKey(local(2026, 3, 1, 1, 0))).toBe('2026-02-28');
  });

  it('année bissextile : 1er mars 2028 à 1 h compte pour le 29 février', () => {
    expect(dayKey(local(2028, 3, 1, 1, 0))).toBe('2028-02-29');
  });

  it('nouvel an : 1er janvier à 3 h compte pour le 31 décembre', () => {
    expect(dayKey(local(2027, 1, 1, 3, 0))).toBe('2026-12-31');
  });

  describe('passage à l’heure d’été (29 mars 2026, 2 h → 3 h)', () => {
    it('3 h 30 compte encore pour la veille', () => {
      expect(dayKey(local(2026, 3, 29, 3, 30))).toBe('2026-03-28');
    });

    it('4 h 00 et 4 h 30 comptent pour le jour même (piège du « moins 4 heures »)', () => {
      expect(dayKey(local(2026, 3, 29, 4, 0))).toBe('2026-03-29');
      expect(dayKey(local(2026, 3, 29, 4, 30))).toBe('2026-03-29');
    });
  });

  describe('passage à l’heure d’hiver (25 octobre 2026, 3 h → 2 h)', () => {
    it('les deux « 2 h 30 » de la nuit comptent pour la veille', () => {
      // Instants exacts en UTC : 00:30Z = 2 h 30 heure d'été, 01:30Z = 2 h 30 heure d'hiver.
      expect(dayKey(new Date('2026-10-25T00:30:00Z'))).toBe('2026-10-24');
      expect(dayKey(new Date('2026-10-25T01:30:00Z'))).toBe('2026-10-24');
    });

    it('4 h 00 compte pour le jour même', () => {
      expect(dayKey(local(2026, 10, 25, 4, 0))).toBe('2026-10-25');
    });
  });
});

describe('daysAgo : jours écoulés (règle des 4 h)', () => {
  it('même jour, veille, semaine', async () => {
    const { daysAgo } = await import('../../src/core/gamification');
    const now = local(2026, 12, 10, 14);
    expect(daysAgo(local(2026, 12, 10, 9), now)).toBe(0);
    expect(daysAgo(local(2026, 12, 9, 22), now)).toBe(1);
    expect(daysAgo(local(2026, 12, 3, 12), now)).toBe(7);
  });

  it('2 h du matin compte pour la veille', async () => {
    const { daysAgo } = await import('../../src/core/gamification');
    expect(daysAgo(local(2026, 12, 10, 2), local(2026, 12, 10, 14))).toBe(1);
  });

  it('à travers le changement d’heure', async () => {
    const { daysAgo } = await import('../../src/core/gamification');
    expect(daysAgo(local(2026, 3, 28, 12), local(2026, 3, 30, 12))).toBe(2);
    expect(daysAgo(local(2026, 10, 24, 12), local(2026, 10, 26, 12))).toBe(2);
  });
});
