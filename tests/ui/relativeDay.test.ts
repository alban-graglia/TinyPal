import { describe, expect, it } from 'vitest';
import { relativeDay } from '../../src/ui/relativeDay';

// Heure de Paris (forcée dans vite.config.ts). « Maintenant » : 10 juin à 15 h.
const now = new Date('2026-06-10T15:00:00+02:00');
const at = (iso: string) => new Date(iso).toISOString();

describe('date en mots simples (tiroir)', () => {
  it('aujourd’hui, y compris avant 4 h du matin le lendemain', () => {
    expect(relativeDay(at('2026-06-10T08:00:00+02:00'), now)).toBe('aujourd’hui');
    expect(relativeDay(at('2026-06-10T05:00:00+02:00'), new Date('2026-06-11T03:30:00+02:00'))).toBe(
      'aujourd’hui',
    );
  });

  it('hier, puis il y a N jours', () => {
    expect(relativeDay(at('2026-06-09T20:00:00+02:00'), now)).toBe('hier');
    expect(relativeDay(at('2026-06-07T12:00:00+02:00'), now)).toBe('il y a 3 jours');
    expect(relativeDay(at('2026-06-04T12:00:00+02:00'), now)).toBe('il y a 6 jours');
  });

  it('la semaine dernière, puis il y a un moment', () => {
    expect(relativeDay(at('2026-06-03T12:00:00+02:00'), now)).toBe('la semaine dernière');
    expect(relativeDay(at('2026-05-28T12:00:00+02:00'), now)).toBe('la semaine dernière');
    expect(relativeDay(at('2026-05-27T12:00:00+02:00'), now)).toBe('il y a un moment');
  });
});
