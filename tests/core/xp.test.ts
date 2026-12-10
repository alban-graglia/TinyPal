import { describe, expect, it } from 'vitest';
import {
  captureBrainDump,
  completeQuest,
  levelUp,
  questsDoneToday,
  rollCritical,
  validateStep,
  xpTotalFromEvents,
} from '../../src/core/gamification';
import type { GameEvent } from '../../src/core/models';
import { CRIT, NO_CRIT, ctx, fixedRng, local, rctx, sequentialIds } from './helpers';

const NOW = local(2026, 12, 10, 14, 30);

describe('micro-étape validée', () => {
  it('rapporte 25 XP sans coup critique', () => {
    const e = validateStep({ questId: 'q1', stepId: 's1' }, rctx(NOW, NO_CRIT));
    expect(e).toEqual({
      id: 'id-1',
      type: 'step_done',
      at: NOW.toISOString(),
      dayKey: '2026-12-10',
      xp: 25,
      questId: 'q1',
      stepId: 's1',
      critical: false,
    });
  });

  it('rapporte 50 XP sur un coup critique', () => {
    const e = validateStep({ questId: 'q1', stepId: 's1' }, rctx(NOW, CRIT));
    expect(e.critical).toBe(true);
    expect(e.xp).toBe(50);
  });

  it('utilise le jour de référence (2 h du matin = la veille)', () => {
    const e = validateStep({ questId: 'q1', stepId: 's1' }, rctx(local(2026, 12, 10, 2), NO_CRIT));
    expect(e.dayKey).toBe('2026-12-09');
  });
});

describe('coup critique : 1 chance sur 8', () => {
  it('se déclenche juste sous 1/8 et pas à 1/8', () => {
    expect(rollCritical(fixedRng(0))).toBe(true);
    expect(rollCritical(fixedRng(0.1249))).toBe(true);
    expect(rollCritical(fixedRng(0.125))).toBe(false);
    expect(rollCritical(fixedRng(0.9999))).toBe(false);
  });

  it('sur 8 tirages répartis régulièrement, exactement 1 critique', () => {
    const values = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i / 8 + 0.01);
    const crits = values.filter((v) => rollCritical(fixedRng(v)));
    expect(crits).toHaveLength(1);
  });

  it('consomme exactement un tirage par étape', () => {
    let calls = 0;
    const rng = () => {
      calls++;
      return 0.5;
    };
    validateStep({ questId: 'q1', stepId: 's1' }, rctx(NOW, rng));
    expect(calls).toBe(1);
  });
});

describe('quête terminée', () => {
  it('rapporte un bonus de 100 XP, jamais doublé', () => {
    const e = completeQuest({ questId: 'q1' }, ctx(NOW));
    expect(e).toEqual({
      id: 'id-1',
      type: 'quest_done',
      at: NOW.toISOString(),
      dayKey: '2026-12-10',
      xp: 100,
      questId: 'q1',
    });
    expect(e).not.toHaveProperty('critical');
  });

  it('quête de 5 étapes = 5 × 25 + 100 = 225 XP (exemple de la doc)', () => {
    const newId = sequentialIds();
    const events: GameEvent[] = [1, 2, 3, 4, 5].map((i) =>
      validateStep({ questId: 'q1', stepId: `s${i}` }, rctx(NOW, NO_CRIT, newId)),
    );
    events.push(completeQuest({ questId: 'q1' }, ctx(NOW, newId)));
    expect(xpTotalFromEvents(events)).toBe(225);
  });

  it('quête sans micro-étapes : 100 XP seulement', () => {
    expect(xpTotalFromEvents([completeQuest({ questId: 'q1' }, ctx(NOW))])).toBe(100);
  });

  it('total affiché à la fin de quête : +125, ou +150 si la dernière étape est critique', () => {
    const last = validateStep({ questId: 'q1', stepId: 's5' }, rctx(NOW, NO_CRIT));
    const bonus = completeQuest({ questId: 'q1' }, ctx(NOW));
    expect(xpTotalFromEvents([last, bonus])).toBe(125);

    const lastCrit = validateStep({ questId: 'q1', stepId: 's5' }, rctx(NOW, CRIT));
    expect(xpTotalFromEvents([lastCrit, bonus])).toBe(150);
  });
});

describe('vide-cerveau', () => {
  function captureMany(count: number, at: Date, start: GameEvent[] = []) {
    const events = [...start];
    const newId = sequentialIds(`c${start.length}`);
    for (let i = 0; i < count; i++) {
      events.push(captureBrainDump({ brainDumpId: `b${i}` }, events, ctx(at, newId)));
    }
    return events;
  }

  it('rapporte 5 XP', () => {
    const e = captureBrainDump({ brainDumpId: 'b1' }, [], ctx(NOW));
    expect(e).toEqual({
      id: 'id-1',
      type: 'braindump_captured',
      at: NOW.toISOString(),
      dayKey: '2026-12-10',
      xp: 5,
      brainDumpId: 'b1',
    });
  });

  it('les 10 premières captures du jour rapportent 5 XP, les suivantes 0 (mais sont enregistrées)', () => {
    const events = captureMany(12, NOW);
    expect(events.map((e) => e.xp)).toEqual([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0]);
    expect(xpTotalFromEvents(events)).toBe(50);
  });

  it('le plafond repart à zéro à 4 h du matin, pas à minuit', () => {
    const day1 = captureMany(10, local(2026, 12, 10, 22));
    // 3 h 59 le lendemain : encore la même journée de référence → plafond atteint.
    const night = captureBrainDump({ brainDumpId: 'n' }, day1, ctx(local(2026, 12, 11, 3, 59)));
    expect(night.xp).toBe(0);
    // 4 h 00 : nouvelle journée → de nouveau 5 XP.
    const morning = captureBrainDump({ brainDumpId: 'm' }, day1, ctx(local(2026, 12, 11, 4, 0)));
    expect(morning.xp).toBe(5);
  });

  it('les autres événements ne comptent pas dans le plafond', () => {
    const steps: GameEvent[] = Array.from({ length: 20 }, (_, i) =>
      validateStep({ questId: 'q', stepId: `s${i}` }, rctx(NOW, NO_CRIT)),
    );
    expect(captureBrainDump({ brainDumpId: 'b' }, steps, ctx(NOW)).xp).toBe(5);
  });
});

describe('XP totale', () => {
  it('vaut 0 sans événement', () => {
    expect(xpTotalFromEvents([])).toBe(0);
  });

  it('ignore une XP négative ou invalide (on ne perd jamais d’XP)', () => {
    const good = completeQuest({ questId: 'q' }, ctx(NOW));
    const bad = [
      { ...good, id: 'x1', xp: -500 },
      { ...good, id: 'x2', xp: Number.NaN },
    ];
    expect(xpTotalFromEvents([good, ...bad])).toBe(100);
  });

  it('ne baisse jamais quand on ajoute des événements', () => {
    const newId = sequentialIds();
    const events: GameEvent[] = [];
    let previous = 0;
    for (let i = 0; i < 50; i++) {
      events.push(
        i % 5 === 4
          ? completeQuest({ questId: `q${i}` }, ctx(NOW, newId))
          : validateStep({ questId: `q${i}`, stepId: `s${i}` }, rctx(NOW, fixedRng((i % 8) / 8), newId)),
      );
      const total = xpTotalFromEvents(events);
      expect(total).toBeGreaterThanOrEqual(previous);
      previous = total;
    }
  });
});

describe('compteur du jour', () => {
  it('compte les quêtes terminées aujourd’hui seulement', () => {
    const events = [
      completeQuest({ questId: 'hier' }, ctx(local(2026, 12, 9, 20))),
      completeQuest({ questId: 'a' }, ctx(local(2026, 12, 10, 9))),
      completeQuest({ questId: 'b' }, ctx(local(2026, 12, 10, 18))),
      validateStep({ questId: 'c', stepId: 's' }, rctx(local(2026, 12, 10, 18), NO_CRIT)),
    ];
    expect(questsDoneToday(events, NOW)).toBe(2);
  });

  it('une quête finie à 1 h du matin compte encore pour la veille', () => {
    const events = [completeQuest({ questId: 'nuit' }, ctx(local(2026, 12, 11, 1)))];
    expect(questsDoneToday(events, local(2026, 12, 10, 23))).toBe(1);
    expect(questsDoneToday(events, local(2026, 12, 11, 10))).toBe(0);
  });

  it('vaut 0 sans aucune quête terminée', () => {
    expect(questsDoneToday([], NOW)).toBe(0);
  });
});

describe('passage de niveau', () => {
  it('signale le niveau atteint quand on franchit 1000 XP', () => {
    expect(levelUp(975, 1100)).toBe(1);
  });

  it('ne signale rien sans changement de niveau', () => {
    expect(levelUp(100, 225)).toBeNull();
    expect(levelUp(1000, 1000)).toBeNull();
  });

  it('signale le dernier niveau atteint si on en saute plusieurs', () => {
    expect(levelUp(900, 3050)).toBe(3);
  });

  it('ne signale jamais de baisse', () => {
    expect(levelUp(2500, 100)).toBeNull();
  });
});
