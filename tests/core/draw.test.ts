import { describe, expect, it } from 'vitest';
import type { Energy, Quest, QuestStatus } from '../../src/core/models';
import { drawCandidates, drawQuest, energyFits } from '../../src/core/rules';
import { fixedRng } from './helpers';

function quest(id: string, energy: Energy, status: QuestStatus = 'reserve'): Quest {
  return {
    id,
    title: id,
    energy,
    durationMin: null,
    status,
    steps: [],
    createdAt: '2026-12-10T10:00:00.000Z',
    completedAt: null,
    sourceBrainDumpId: null,
  };
}

const ids = (qs: Quest[]) => qs.map((q) => q.id).sort();

describe('énergie compatible', () => {
  it('une quête convient si son énergie est égale ou inférieure', () => {
    expect(energyFits('low', 'low')).toBe(true);
    expect(energyFits('low', 'high')).toBe(true);
    expect(energyFits('normal', 'normal')).toBe(true);
    expect(energyFits('normal', 'low')).toBe(false);
    expect(energyFits('high', 'normal')).toBe(false);
    expect(energyFits('high', 'high')).toBe(true);
  });
});

describe('candidates au tirage', () => {
  const quests = [
    quest('L', 'low'),
    quest('N', 'normal'),
    quest('H', 'high'),
    quest('active', 'low', 'active'),
    quest('aside', 'low', 'aside'),
    quest('done', 'low', 'done'),
    quest('archived', 'low', 'archived'),
  ];

  it('batterie faible : seulement les quêtes « low » en réserve', () => {
    expect(ids(drawCandidates(quests, 'low'))).toEqual(['L']);
  });

  it('mode normal : « low » et « normal »', () => {
    expect(ids(drawCandidates(quests, 'normal'))).toEqual(['L', 'N']);
  });

  it('grosse patate : toutes les quêtes en réserve', () => {
    expect(ids(drawCandidates(quests, 'high'))).toEqual(['H', 'L', 'N']);
  });

  it('ignore les quêtes active, mises de côté, terminées et archivées', () => {
    const all = drawCandidates(quests, 'high').map((q) => q.status);
    expect(all.every((s) => s === 'reserve')).toBe(true);
  });
});

describe('tirage', () => {
  const quests = [quest('A', 'low'), quest('B', 'low'), quest('C', 'low')];

  it('aucune candidate : quest = null', () => {
    expect(drawQuest([quest('H', 'high')], 'low', null, fixedRng(0))).toEqual({
      quest: null,
      candidateCount: 0,
    });
    expect(drawQuest([], 'high', null, fixedRng(0))).toEqual({ quest: null, candidateCount: 0 });
  });

  it('tirage uniforme : chaque tranche du hasard donne une quête différente', () => {
    expect(drawQuest(quests, 'low', null, fixedRng(0)).quest?.id).toBe('A');
    expect(drawQuest(quests, 'low', null, fixedRng(0.34)).quest?.id).toBe('B');
    expect(drawQuest(quests, 'low', null, fixedRng(0.99)).quest?.id).toBe('C');
  });

  it('chaque quête sort aussi souvent que les autres', () => {
    const counts: Record<string, number> = { A: 0, B: 0, C: 0 };
    const steps = 300;
    for (let i = 0; i < steps; i++) {
      const id = drawQuest(quests, 'low', null, fixedRng(i / steps)).quest?.id;
      if (id) counts[id] = (counts[id] ?? 0) + 1;
    }
    expect(counts).toEqual({ A: 100, B: 100, C: 100 });
  });

  it('exclut la quête qui vient d’être proposée', () => {
    for (const r of [0, 0.5, 0.99]) {
      expect(drawQuest(quests, 'low', 'B', fixedRng(r)).quest?.id).not.toBe('B');
    }
  });

  it('avec une seule candidate, la repropose quand même (et l’annonce)', () => {
    const result = drawQuest([quest('seule', 'low')], 'high', 'seule', fixedRng(0.7));
    expect(result).toEqual({ quest: expect.objectContaining({ id: 'seule' }), candidateCount: 1 });
  });

  it('candidateCount compte toutes les compatibles, même la dernière proposée', () => {
    expect(drawQuest(quests, 'low', 'A', fixedRng(0)).candidateCount).toBe(3);
  });

  it('ne plante pas si le générateur renvoie une valeur hors limites', () => {
    for (const bad of [1, 1.5, -0.2, Number.NaN]) {
      expect(drawQuest(quests, 'low', null, fixedRng(bad)).quest).not.toBeNull();
    }
  });
});
