import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n';

describe('textes : accords', () => {
  it('bulle après une étape, au pluriel', () => {
    expect(t.activeQuest.stepDoneBubble(1, 25, 4)).toBe('Étape 1 terminée ! +25 XP. Plus que 4 étapes !');
  });

  it('bulle après une étape, au singulier', () => {
    expect(t.activeQuest.stepDoneBubble(4, 25, 1)).toBe('Étape 4 terminée ! +25 XP. Plus qu’une étape !');
  });

  it('compteur du jour', () => {
    expect(t.questFinished.todayCount(1)).toBe('Déjà 1 quête aujourd’hui');
    expect(t.questFinished.todayCount(2)).toBe('Déjà 2 quêtes aujourd’hui');
  });

  it('en-tête', () => {
    expect(t.header.level(4)).toBe('Niv. 4');
    expect(t.header.xpRatio(750, 1000)).toBe('750/1000 XP');
  });

  it('durée', () => {
    expect(t.energy.duration(10)).toBe('~ 10 min');
  });
});

describe('textes : jamais de formulation négative', () => {
  const all: string[] = [];
  const collect = (v: unknown) => {
    if (typeof v === 'string') all.push(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (typeof v === 'object' && v !== null) Object.values(v).forEach(collect);
  };
  collect(t);

  it.each(['échoué', 'en retard', 'retard', 'raté', 'perdu', 'tu n’as pas', "tu n'as pas", 'échec'])(
    'aucun texte ne contient « %s »',
    (word) => {
      expect(all.filter((s) => s.toLowerCase().includes(word))).toEqual([]);
    },
  );
});
