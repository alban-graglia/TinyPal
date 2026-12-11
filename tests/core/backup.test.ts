import { describe, expect, it } from 'vitest';
import { completeQuest, validateStep } from '../../src/core/gamification';
import { DEFAULT_SETTINGS, type AppData } from '../../src/core/models';
import { createBackup, validateBackup } from '../../src/core/rules';
import { NO_CRIT, ctx, local, rctx, sequentialIds } from './helpers';

const NOW = local(2026, 12, 10, 14, 30);

function sampleData(): AppData {
  const newId = sequentialIds('ev');
  const events = [
    validateStep({ questId: 'q1', stepId: 's1' }, rctx(NOW, NO_CRIT, newId)),
    validateStep({ questId: 'q1', stepId: 's2' }, rctx(NOW, NO_CRIT, newId)),
    completeQuest({ questId: 'q1' }, ctx(NOW, newId)),
  ];
  return {
    quests: [
      {
        id: 'q1',
        title: 'Ranger mon bureau',
        energy: 'low',
        durationMin: 10,
        status: 'done',
        steps: [
          { id: 's1', text: 'Vider la tasse', doneAt: NOW.toISOString() },
          { id: 's2', text: 'Ranger les stylos', doneAt: NOW.toISOString() },
        ],
        createdAt: '2026-12-09T08:00:00.000Z',
        completedAt: NOW.toISOString(),
        sourceBrainDumpId: 'b1',
      },
      {
        id: 'q2',
        title: 'Appeler le dentiste',
        energy: 'normal',
        durationMin: null,
        status: 'active',
        steps: [],
        createdAt: '2026-12-09T08:00:00.000Z',
        completedAt: null,
        sourceBrainDumpId: null,
      },
    ],
    brainDumps: [
      { id: 'b1', text: 'bureau en bazar', createdAt: '2026-12-09T07:00:00.000Z', state: 'converted', questId: 'q1' },
    ],
    events,
    progress: { xpTotal: 150 },
    settings: { ...DEFAULT_SETTINGS, companion: 'otter' },
  };
}

/** Simule un vrai fichier : passage en texte JSON puis relecture. */
const throughJson = (v: unknown): unknown => JSON.parse(JSON.stringify(v));

describe('export puis import', () => {
  it('les données identiques ressortent', () => {
    const data = sampleData();
    const file = createBackup(data, NOW);
    const result = validateBackup(throughJson(file));
    expect(result).toEqual({ ok: true, value: { data, xpCorrected: false } });
  });

  it('le fichier contient la version et la date d’export', () => {
    const file = createBackup(sampleData(), NOW);
    expect(file.schemaVersion).toBe(1);
    expect(file.exportedAt).toBe(NOW.toISOString());
  });

  it('l’XP exportée est toujours la somme des événements', () => {
    const data = { ...sampleData(), progress: { xpTotal: 99999 } };
    expect(createBackup(data, NOW).progress.xpTotal).toBe(150);
  });
});

describe('import : XP totale', () => {
  it('en cas d’écart, on garde la somme des événements', () => {
    const file = throughJson({ ...createBackup(sampleData(), NOW), progress: { xpTotal: 5000 } });
    const result = validateBackup(file);
    expect(result.ok && result.value.data.progress.xpTotal).toBe(150);
    expect(result.ok && result.value.xpCorrected).toBe(true);
  });
});

describe('import : fichiers refusés sans rien garder', () => {
  const valid = () => throughJson(createBackup(sampleData(), NOW)) as Record<string, unknown>;

  it.each([
    ['du texte', 'coucou', 'not_an_object'],
    ['null', null, 'not_an_object'],
    ['une liste', [], 'not_an_object'],
  ])('%s', (_label, input, reason) => {
    expect(validateBackup(input)).toEqual({ ok: false, reason });
  });

  it('version absente ou inconnue (fichier d’une version future)', () => {
    const { schemaVersion: _, ...noVersion } = valid();
    expect(validateBackup(noVersion)).toEqual({ ok: false, reason: 'unsupported_version' });
    expect(validateBackup({ ...valid(), schemaVersion: 2 })).toEqual({
      ok: false,
      reason: 'unsupported_version',
    });
  });

  it('liste de quêtes absente', () => {
    const { quests: _, ...rest } = valid();
    expect(validateBackup(rest)).toEqual({ ok: false, reason: 'invalid_quests' });
  });

  it('quête au titre trop long, à l’énergie inconnue ou avec plus de 10 étapes', () => {
    const base = valid();
    const quests = base.quests as Record<string, unknown>[];
    const withQuest = (patch: Record<string, unknown>) => ({
      ...base,
      quests: [{ ...quests[0], ...patch }],
    });
    expect(validateBackup(withQuest({ title: 'a'.repeat(81) })).ok).toBe(false);
    expect(validateBackup(withQuest({ energy: 'extreme' })).ok).toBe(false);
    expect(validateBackup(withQuest({ durationMin: 15 })).ok).toBe(false);
    const steps = Array.from({ length: 11 }, (_, i) => ({ id: `x${i}`, text: 't', doneAt: null }));
    expect(validateBackup(withQuest({ steps }))).toEqual({ ok: false, reason: 'invalid_quests' });
  });

  it('idée vide', () => {
    const base = valid();
    const bd = (base.brainDumps as Record<string, unknown>[])[0];
    expect(validateBackup({ ...base, brainDumps: [{ ...bd, text: '   ' }] })).toEqual({
      ok: false,
      reason: 'invalid_brain_dumps',
    });
  });

  it('événement avec XP négative, type inconnu ou champ manquant', () => {
    const base = valid();
    const ev = (base.events as Record<string, unknown>[])[0];
    for (const patch of [{ xp: -25 }, { type: 'cheat' }, { stepId: undefined }, { dayKey: '10/12/2026' }]) {
      expect(validateBackup({ ...base, events: [{ ...ev, ...patch }] })).toEqual({
        ok: false,
        reason: 'invalid_events',
      });
    }
  });

  it('deux quêtes actives', () => {
    const base = valid();
    const quests = (base.quests as Record<string, unknown>[]).map((q) => ({ ...q, status: 'active' }));
    expect(validateBackup({ ...base, quests })).toEqual({ ok: false, reason: 'several_active_quests' });
  });

  it('identifiants en double', () => {
    const base = valid();
    const events = base.events as unknown[];
    expect(validateBackup({ ...base, events: [...events, events[0]] })).toEqual({
      ok: false,
      reason: 'duplicate_ids',
    });
  });

  it('réglage invalide', () => {
    expect(validateBackup({ ...valid(), settings: { volume: 3 } })).toEqual({
      ok: false,
      reason: 'invalid_settings',
    });
    expect(validateBackup({ ...valid(), settings: { companion: 'dragon' } })).toEqual({
      ok: false,
      reason: 'invalid_settings',
    });
  });
});

describe('import : tolérance', () => {
  const valid = () => throughJson(createBackup(sampleData(), NOW)) as Record<string, unknown>;

  it('réglages absents ou incomplets : valeurs par défaut', () => {
    const { settings: _, ...noSettings } = valid();
    const r1 = validateBackup(noSettings);
    expect(r1.ok && r1.value.data.settings).toEqual(DEFAULT_SETTINGS);

    const r2 = validateBackup({ ...valid(), settings: { companion: 'red-panda' } });
    expect(r2.ok && r2.value.data.settings).toEqual({ ...DEFAULT_SETTINGS, companion: 'red-panda' });
  });

  it('une sauvegarde de la 1.0.0 avec le raton (« racoon ») est acceptée et corrigée', () => {
    const r = validateBackup({ ...valid(), settings: { ...DEFAULT_SETTINGS, companion: 'racoon' } });
    expect(r.ok && r.value.data.settings.companion).toBe('raccoon');
  });

  it('les champs inconnus sont ignorés, pas recopiés', () => {
    const base = valid();
    const quests = (base.quests as Record<string, unknown>[]).map((q) => ({ ...q, pirate: 'arr' }));
    const result = validateBackup({ ...base, quests, extra: true });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.data.quests[0]).not.toHaveProperty('pirate');
  });

  it('une sauvegarde vide est valide', () => {
    const file = createBackup(
      { quests: [], brainDumps: [], events: [], progress: { xpTotal: 0 }, settings: DEFAULT_SETTINGS },
      NOW,
    );
    const result = validateBackup(throughJson(file));
    expect(result.ok && result.value.data.progress.xpTotal).toBe(0);
  });
});
