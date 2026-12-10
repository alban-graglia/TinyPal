<script lang="ts">
  // Pastille d'énergie compacte (icône + libellé) à gauche, durée estimée à droite.
  import type { DurationMin, Energy } from '../../core/models';
  import { t } from '../../i18n';
  import EnergyIcon from './EnergyIcon.svelte';

  interface Props {
    energy: Energy;
    durationMin: DurationMin | null;
    /** small : version de la proposition du tirage (écran 06). */
    small?: boolean;
  }

  let { energy, durationMin, small = false }: Props = $props();
</script>

<div class={['meta', { small }]}>
  <span class="pill">
    <EnergyIcon {energy} size={small ? 18 : 28} />
    <span>{t.energy.label[energy]}</span>
  </span>
  {#if durationMin !== null}
    <span class="duration">{t.energy.duration(durationMin)}</span>
  {/if}
</div>

<style>
  .meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3) var(--space-1) var(--space-2);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-pill);
    background: var(--color-button-secondary-bg);
    font-size: var(--font-size-body);
  }

  .duration {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  .small .pill {
    font-size: var(--font-size-caption);
    padding: 2px var(--space-2) 2px var(--space-1);
  }
</style>
