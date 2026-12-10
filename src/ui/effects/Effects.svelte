<script module lang="ts">
  import type { EffectKind } from './particles';

  type Listener = (kind: EffectKind, origin: { x: number; y: number } | null) => void;
  let listener: Listener | null = null;

  /**
   * Lance un effet visuel. `origin` : centre de l'élément touché (null : milieu de l'écran).
   * Ne fait rien si la couche d'effets n'est pas affichée (tests).
   */
  export function playEffect(kind: EffectKind, origin: { x: number; y: number } | null = null): void {
    listener?.(kind, origin);
  }
</script>

<script lang="ts">
  // Couche transparente par-dessus l'écran : dessine les effets, ne bloque jamais les taps.
  import { onMount } from 'svelte';
  import { motionScale } from '../motion';
  import { createBurst, particleOpacity, stepParticles, type Palette, type Particle } from './particles';

  let canvas = $state<HTMLCanvasElement>();
  let particles: Particle[] = [];
  let frame = 0;
  let last = 0;

  /** Couleurs lues dans les tokens du thème (aucune couleur écrite ici). */
  function palette(): Palette {
    const css = getComputedStyle(document.documentElement);
    const token = (name: string) => css.getPropertyValue(name).trim();
    return {
      reward: token('--color-accent-reward'),
      light: token('--color-text-main'),
      confetti: [
        token('--color-accent-reward'),
        token('--color-accent-main'),
        token('--color-energy-low'),
        token('--color-energy-normal'),
        token('--color-energy-high'),
      ],
    };
  }

  function resize() {
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.getContext('2d')?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw(now: number) {
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    // Entre 0 et 50 ms d'un coup (onglet en arrière-plan, horloges décalées) pour éviter les sauts.
    particles = stepParticles(particles, Math.max(0, Math.min(50, now - last)));
    last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of particles) {
      ctx.globalAlpha = particleOpacity(p);
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        // Petit halo lumineux autour de chaque étincelle.
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.size * 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    // L'animation s'arrête dès qu'il n'y a plus rien à dessiner (économie de batterie).
    frame = particles.length > 0 ? requestAnimationFrame(draw) : 0;
  }

  onMount(() => {
    resize();
    window.addEventListener('resize', resize);
    listener = (kind, origin) => {
      try {
        const width = window.innerWidth;
        const height = window.innerHeight;
        particles = particles.concat(
          createBurst({
            kind,
            origin: origin ?? { x: width / 2, y: height / 2 },
            width,
            height,
            palette: palette(),
            rng: Math.random,
            motion: motionScale(),
          }),
        );
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(draw);
        }
      } catch {
        // Effet impossible (canvas indisponible) : la récompense reste le texte et la barre d'XP.
      }
    };
    return () => {
      listener = null;
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
    };
  });
</script>

<canvas bind:this={canvas} class="effects" aria-hidden="true"></canvas>

<style>
  .effects {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 15;
    pointer-events: none;
  }
</style>
