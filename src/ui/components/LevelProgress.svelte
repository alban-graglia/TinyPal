<script lang="ts">
  // « Niv. N », « xp/1000 XP » et la barre d'XP du niveau en cours.
  // Les calculs viennent de core/gamification : aucune règle ici.
  import { untrack } from 'svelte';
  import { XP_PER_LEVEL, levelFromXp, xpInLevel } from '../../core/gamification';
  import { t } from '../../i18n';

  interface Props {
    xpTotal: number;
  }

  let { xpTotal }: Props = $props();

  /** Durée du remplissage (doit suivre --duration-reward). */
  const FILL_MS = 600;

  // Valeurs affichées (elles suivent xpTotal avec une animation).
  let shownLevel = $state(untrack(() => levelFromXp(xpTotal)));
  let shownInLevel = $state(untrack(() => xpInLevel(xpTotal)));
  let animated = $state(true);
  let lastXp = untrack(() => xpTotal);
  let timers: ReturnType<typeof setTimeout>[] = [];

  $effect(() => {
    const target = xpTotal;
    untrack(() => update(target));
    return () => timers.forEach(clearTimeout);
  });

  function update(target: number) {
    const from = lastXp;
    lastXp = target;
    timers.forEach(clearTimeout);
    timers = [];

    if (levelFromXp(target) <= levelFromXp(from)) {
      animated = true;
      shownLevel = levelFromXp(target);
      shownInLevel = xpInLevel(target);
      return;
    }
    // Niveau franchi : la barre monte jusqu'à 100 %, puis repart du début du nouveau niveau.
    animated = true;
    shownInLevel = XP_PER_LEVEL;
    timers.push(
      setTimeout(() => {
        animated = false;
        shownLevel = levelFromXp(target);
        shownInLevel = 0;
        timers.push(
          setTimeout(() => {
            animated = true;
            shownInLevel = xpInLevel(target);
          }, 30),
        );
      }, FILL_MS + 100),
    );
  }

  const percent = $derived(Math.min(100, (shownInLevel / XP_PER_LEVEL) * 100));
</script>

<div class="progress">
  <div class="labels">
    <span class="level">{t.header.level(shownLevel)}</span>
    <span class="ratio">{t.header.xpRatio(Math.min(shownInLevel, XP_PER_LEVEL), XP_PER_LEVEL)}</span>
  </div>
  <div
    class="track"
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={XP_PER_LEVEL}
    aria-valuenow={Math.round(shownInLevel)}
    aria-label={t.header.level(shownLevel)}
  >
    <div class={['fill', { animated }]} style:width={`${percent}%`}></div>
  </div>
</div>

<style>
  .progress {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    flex: 1;
    max-width: 200px;
  }

  .labels {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-2);
  }

  .level {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-bold);
  }

  .ratio {
    font-size: var(--font-size-caption);
    color: var(--color-text-sub);
  }

  .track {
    height: var(--xp-bar-height);
    border-radius: var(--radius-pill);
    background: var(--color-xp-track);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    border-radius: var(--radius-pill);
    background: var(--gradient-xp-fill);
  }

  .fill.animated {
    transition: width calc(var(--duration-reward) * var(--motion-scale)) var(--easing-soft);
  }
</style>
