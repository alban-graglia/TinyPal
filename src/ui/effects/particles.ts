/**
 * Calcul des effets visuels (étincelles, éclat critique, confettis), sans dessin :
 * testable seul, avec un hasard injectable.
 * En animations réduites (`motion` = 0), rien ne bouge ni ne grandit : les particules apparaissent et s'effacent.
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
  /** Rayon (étincelle, anneau) ou longueur (confetti), en pixels. */
  size: number;
  /** Croissance du rayon (pixels par ms), pour l'anneau. */
  grow: number;
  color: string;
  shape: 'spark' | 'rect' | 'ring';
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

/** Nombre de particules par effet (sans compter l'anneau) : visible, mais léger pour le téléphone. */
export const PARTICLE_COUNT: Readonly<Record<EffectKind, number>> = {
  sparkle: 24,
  critical: 48,
  confetti: 110,
};

/** Anneau doré qui part du bouton touché (étincelles et coup critique). */
function ring(o: BurstOptions, critical: boolean): Particle {
  return {
    x: o.origin.x,
    y: o.origin.y,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    // En animations réduites, l'anneau a directement sa taille finale et s'efface sur place.
    size: o.motion > 0 ? 12 : critical ? 90 : 60,
    grow: (critical ? 0.3 : 0.2) * o.motion,
    color: o.palette.reward,
    shape: 'ring',
    age: 0,
    life: critical ? 650 : 500,
    gravity: 0,
  };
}

function confetti(o: BurstOptions): Particle {
  const { rng, motion } = o;
  return {
    x: between(rng, 0, o.width),
    // Une partie démarre déjà dans l'écran : on voit des confettis tout de suite.
    y: motion > 0 ? between(rng, -o.height * 0.4, o.height * 0.15) : between(rng, 0, o.height * 0.7),
    vx: between(rng, -0.08, 0.08) * motion,
    vy: between(rng, 0.12, 0.3) * motion,
    angle: between(rng, 0, Math.PI * 2),
    spin: between(rng, -0.012, 0.012) * motion,
    size: between(rng, 9, 15),
    grow: 0,
    color: pick(rng, o.palette.confetti),
    shape: 'rect',
    age: 0,
    life: between(rng, 2200, 2900),
    gravity: 0.0002 * motion,
  };
}

function spark(o: BurstOptions, critical: boolean): Particle {
  const { rng, motion } = o;
  const direction = between(rng, 0, Math.PI * 2);
  const speed = between(rng, 0.15, critical ? 0.55 : 0.38) * motion;
  // En animations réduites, les étincelles sont posées autour du point de départ.
  const spread = motion > 0 ? 0 : between(rng, 15, critical ? 110 : 70);
  return {
    x: o.origin.x + Math.cos(direction) * spread,
    y: o.origin.y + Math.sin(direction) * spread,
    vx: Math.cos(direction) * speed,
    vy: Math.sin(direction) * speed,
    angle: 0,
    spin: 0,
    size: between(rng, 3, critical ? 7 : 5.5),
    grow: 0,
    color: critical && rng() < 0.3 ? o.palette.light : o.palette.reward,
    shape: 'spark',
    age: 0,
    life: between(rng, 700, critical ? 1200 : 950),
    gravity: 0.0004 * motion,
  };
}

export function createBurst(o: BurstOptions): Particle[] {
  const particles: Particle[] = [];
  if (o.kind !== 'confetti') particles.push(ring(o, o.kind === 'critical'));
  for (let i = 0; i < PARTICLE_COUNT[o.kind]; i++) {
    particles.push(o.kind === 'confetti' ? confetti(o) : spark(o, o.kind === 'critical'));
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
    next.push({
      ...p,
      age,
      vy,
      x: p.x + p.vx * dt,
      y: p.y + vy * dt,
      angle: p.angle + p.spin * dt,
      size: p.size + p.grow * dt,
    });
  }
  return next;
}

/** Opacité d'une particule : pleine au début, s'efface doucement sur la fin de sa vie. */
export function particleOpacity(p: Particle): number {
  // L'anneau s'efface dès le départ ; les autres restent pleins la première moitié de leur vie.
  const fadeStart = p.shape === 'ring' ? 0 : p.life * 0.5;
  if (p.age <= fadeStart) return 1;
  return Math.max(0, 1 - (p.age - fadeStart) / (p.life - fadeStart));
}
