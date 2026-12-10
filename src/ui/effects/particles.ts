/**
 * Calcul des effets visuels (étincelles, éclat critique, confettis), sans dessin :
 * testable seul, avec un hasard injectable.
 * En animations réduites (`motion` = 0), les particules ne bougent pas : elles apparaissent et s'effacent.
 */

export type EffectKind = 'sparkle' | 'critical' | 'confetti';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Rotation (radians) et vitesse de rotation, pour les confettis. */
  angle: number;
  spin: number;
  size: number;
  color: string;
  shape: 'spark' | 'rect';
  /** Âge et durée de vie, en millisecondes. */
  age: number;
  life: number;
  /** Pesanteur (pixels par ms²). */
  gravity: number;
}

export interface Palette {
  /** Couleur des étincelles (accent récompense). */
  reward: string;
  /** Couleur claire (texte principal), pour le cœur de l'éclat critique. */
  light: string;
  /** Couleurs des confettis. */
  confetti: readonly string[];
}

export interface BurstOptions {
  kind: EffectKind;
  /** Point de départ (étincelles) ; les confettis tombent du haut de l'écran. */
  origin: { x: number; y: number };
  /** Taille de l'écran. */
  width: number;
  height: number;
  palette: Palette;
  rng: () => number;
  /** 1 = mouvement normal, 0 = animations réduites. */
  motion: number;
}

const between = (rng: () => number, min: number, max: number) => min + rng() * (max - min);
const pick = <T>(rng: () => number, items: readonly T[]): T => items[Math.floor(rng() * items.length)] ?? items[0]!;

/** Nombre de particules par effet (gardé petit : léger pour le téléphone). */
export const PARTICLE_COUNT: Readonly<Record<EffectKind, number>> = {
  sparkle: 14,
  critical: 32,
  confetti: 70,
};

export function createBurst(o: BurstOptions): Particle[] {
  const { rng, motion } = o;
  const particles: Particle[] = [];
  for (let i = 0; i < PARTICLE_COUNT[o.kind]; i++) {
    if (o.kind === 'confetti') {
      particles.push({
        x: between(rng, 0, o.width),
        y: motion > 0 ? between(rng, -o.height * 0.3, -10) : between(rng, 0, o.height * 0.6),
        vx: between(rng, -0.08, 0.08) * motion,
        vy: between(rng, 0.12, 0.3) * motion,
        angle: between(rng, 0, Math.PI * 2),
        spin: between(rng, -0.01, 0.01) * motion,
        size: between(rng, 6, 10),
        color: pick(rng, o.palette.confetti),
        shape: 'rect',
        age: 0,
        life: between(rng, 1600, 2200),
        gravity: 0.0002 * motion,
      });
    } else {
      const critical = o.kind === 'critical';
      const direction = between(rng, 0, Math.PI * 2);
      const speed = between(rng, 0.12, critical ? 0.45 : 0.3) * motion;
      // En animations réduites, les étincelles sont posées autour du point de départ.
      const spread = motion > 0 ? 0 : between(rng, 10, critical ? 70 : 40);
      particles.push({
        x: o.origin.x + Math.cos(direction) * spread,
        y: o.origin.y + Math.sin(direction) * spread,
        vx: Math.cos(direction) * speed,
        vy: Math.sin(direction) * speed,
        angle: 0,
        spin: 0,
        size: between(rng, 2, critical ? 5 : 4),
        color: critical && rng() < 0.3 ? o.palette.light : o.palette.reward,
        shape: 'spark',
        age: 0,
        life: between(rng, 500, critical ? 900 : 700),
        gravity: 0.0004 * motion,
      });
    }
  }
  return particles;
}

/** Fait avancer les particules de `dt` millisecondes ; retire celles qui ont fini leur vie. */
export function stepParticles(particles: readonly Particle[], dt: number): Particle[] {
  const next: Particle[] = [];
  for (const p of particles) {
    const age = p.age + dt;
    if (age >= p.life) continue;
    const vy = p.vy + p.gravity * dt;
    next.push({ ...p, age, vy, x: p.x + p.vx * dt, y: p.y + vy * dt, angle: p.angle + p.spin * dt });
  }
  return next;
}

/** Opacité d'une particule : pleine au début, s'efface doucement sur la fin de sa vie. */
export function particleOpacity(p: Particle): number {
  const fadeStart = p.life * 0.5;
  if (p.age <= fadeStart) return 1;
  return Math.max(0, 1 - (p.age - fadeStart) / (p.life - fadeStart));
}
