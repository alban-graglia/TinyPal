import { describe, expect, it, vi } from 'vitest';
import { createFeedback, rewardsForFinish, rewardsForStep, type FeedbackDeps } from '../../src/app/feedback';

function setup(settings = { soundOn: true, volume: 0.3, hapticsOn: true }) {
  const later: Array<() => void> = [];
  const deps = {
    sounds: { play: vi.fn(), unlock: vi.fn() },
    haptics: { play: vi.fn() },
    effect: vi.fn(),
    settings: () => settings,
    schedule: (run: () => void) => later.push(run),
  } satisfies FeedbackDeps;
  return { deps, later, feedback: createFeedback(deps) };
}

describe('choix des récompenses', () => {
  it('étape simple, critique, dernière étape', () => {
    expect(rewardsForStep({ questCompleted: false, critical: false, levelReached: null })).toEqual(['step']);
    expect(rewardsForStep({ questCompleted: false, critical: true, levelReached: null })).toEqual(['critical']);
    expect(rewardsForStep({ questCompleted: true, critical: true, levelReached: null })).toEqual(['questDone']);
  });

  it('un niveau atteint s’ajoute après', () => {
    expect(rewardsForStep({ questCompleted: false, critical: false, levelReached: 2 })).toEqual(['step', 'levelUp']);
    expect(rewardsForStep({ questCompleted: true, critical: false, levelReached: 2 })).toEqual(['questDone', 'levelUp']);
    expect(rewardsForFinish(null)).toEqual(['questDone']);
    expect(rewardsForFinish(3)).toEqual(['questDone', 'levelUp']);
  });
});

describe('récompense immédiate', () => {
  it('son au volume réglé, vibration et effet, depuis le bouton touché', () => {
    const { deps, feedback } = setup();
    feedback.celebrate(['critical'], { x: 10, y: 20 });
    expect(deps.sounds.play).toHaveBeenCalledWith('critical', 0.3);
    expect(deps.haptics.play).toHaveBeenCalledWith('celebrate');
    expect(deps.effect).toHaveBeenCalledWith('critical', { x: 10, y: 20 });
  });

  it('sons et vibrations coupés : seul l’effet visuel reste', () => {
    const { deps, feedback } = setup({ soundOn: false, volume: 0.3, hapticsOn: false });
    feedback.celebrate(['questDone']);
    expect(deps.sounds.play).not.toHaveBeenCalled();
    expect(deps.haptics.play).not.toHaveBeenCalled();
    expect(deps.effect).toHaveBeenCalledWith('confetti', null);
  });

  it('les récompenses enchaînées arrivent l’une après l’autre', () => {
    const { deps, later, feedback } = setup();
    feedback.celebrate(['questDone', 'levelUp']);
    expect(deps.sounds.play).toHaveBeenCalledTimes(1);
    later.forEach((run) => run());
    expect(deps.sounds.play).toHaveBeenLastCalledWith('level-up', 0.3);
  });

  it('une récompense qui plante ne bloque rien', () => {
    const { deps, feedback } = setup();
    deps.effect.mockImplementation(() => {
      throw new Error('pas de canvas');
    });
    expect(() => feedback.celebrate(['step'])).not.toThrow();
  });

  it('aperçu du volume seulement si les sons sont activés', () => {
    const on = setup();
    on.feedback.previewSound();
    expect(on.deps.sounds.play).toHaveBeenCalledWith('step-complete', 0.3);
    const off = setup({ soundOn: false, volume: 0.3, hapticsOn: true });
    off.feedback.previewSound();
    expect(off.deps.sounds.play).not.toHaveBeenCalled();
  });
});
