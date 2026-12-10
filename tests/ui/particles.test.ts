import { describe, expect, it } from 'vitest';
import {
  createBurst,
  particleOpacity,
  PARTICLE_COUNT,
  stepParticles,
  type BurstOptions,
} from '../../src/ui/effects/particles';

/** Hasard prévisible : une suite qui tourne. */
function seededRng() {
  let i = 0;
  const values = [0.1, 0.7, 0.3, 0.9, 0.5, 0.2, 0.8, 0.4, 0.6];
  return () => values[i++ % values.length]!;
}

const base = (kind: BurstOptions['kind'], motion = 1): BurstOptions => ({
  kind,
  origin: { x: 200, y: 400 },
  width: 400,
  height: 800,
  palette: { reward: 'gold', light: 'white', confetti: ['a', 'b', 'c'] },
  rng: seededRng(),
  motion,
});

describe('effets visuels', () => {
  it.each(['sparkle', 'critical'] as const)('%s : un anneau + les étincelles', (kind) => {
    const burst = createBurst(base(kind));
    expect(burst).toHaveLength(PARTICLE_COUNT[kind] + 1);
    expect(burst.filter((p) => p.shape === 'ring')).toHaveLength(1);
  });

  it('confettis : pas d’anneau', () => {
    const burst = createBurst(base('confetti'));
    expect(burst).toHaveLength(PARTICLE_COUNT.confetti);
    expect(burst.every((p) => p.shape === 'rect')).toBe(true);
  });

  it('l’anneau grandit, sauf en animations réduites', () => {
    const ringOf = (motion: number) => createBurst(base('sparkle', motion)).find((p) => p.shape === 'ring')!;
    const moving = ringOf(1);
    expect(stepParticles([moving], 200)[0]!.size).toBeGreaterThan(moving.size);
    const still = ringOf(0);
    expect(stepParticles([still], 200)[0]!.size).toBe(still.size);
  });

  it('le coup critique est plus grand que l’étincelle simple', () => {
    expect(PARTICLE_COUNT.critical).toBeGreaterThan(PARTICLE_COUNT.sparkle);
  });

  it('les couleurs viennent de la palette du thème', () => {
    const colors = new Set(createBurst(base('confetti')).map((p) => p.color));
    for (const c of colors) expect(['a', 'b', 'c']).toContain(c);
  });

  it('même hasard, même effet (testable)', () => {
    expect(createBurst(base('critical'))).toEqual(createBurst(base('critical')));
  });

  it('animations réduites : rien ne bouge, les particules s’effacent seulement', () => {
    for (const kind of ['sparkle', 'critical', 'confetti'] as const) {
      const still = createBurst(base(kind, 0));
      const later = stepParticles(still, 300);
      for (const [i, p] of later.entries()) {
        expect(p.x).toBe(still[i]!.x);
        expect(p.y).toBe(still[i]!.y);
        expect(p.angle).toBe(still[i]!.angle);
        expect(p.size).toBe(still[i]!.size);
      }
    }
  });

  it('les particules bougent normalement, puis disparaissent à la fin de leur vie', () => {
    const start = createBurst(base('sparkle'));
    const moved = stepParticles(start, 100);
    expect(moved.some((p, i) => p.x !== start[i]!.x || p.y !== start[i]!.y)).toBe(true);
    expect(stepParticles(start, 5000)).toEqual([]);
  });

  it('opacité : pleine au début, s’efface sur la fin', () => {
    const p = createBurst(base('sparkle')).find((x) => x.shape === 'spark');
    expect(particleOpacity({ ...p!, age: 0 })).toBe(1);
    expect(particleOpacity({ ...p!, age: p!.life * 0.75 })).toBeCloseTo(0.5);
    expect(particleOpacity({ ...p!, age: p!.life })).toBe(0);
  });
});
