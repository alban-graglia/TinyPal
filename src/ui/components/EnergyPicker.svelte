<script lang="ts">
  // Choix de l'énergie : trois tuiles égales, icône au-dessus du libellé (écrans 06 et 07).
  import type { Energy } from '../../core/models';
  import { t } from '../../i18n';
  import { ENERGIES } from '../assets';
  import EnergyIcon from './EnergyIcon.svelte';

  interface Props {
    value: Energy;
    /** Texte lu par les lecteurs d'écran pour le groupe. */
    label: string;
    onchange?: (energy: Energy) => void;
  }

  let { value = $bindable(), label, onchange }: Props = $props();

  function select(energy: Energy) {
    if (energy === value) return;
    value = energy;
    onchange?.(energy);
  }
</script>

<div class="picker" role="radiogroup" aria-label={label}>
  {#each ENERGIES as energy (energy)}
    <button
      type="button"
      role="radio"
      aria-checked={value === energy}
      class={['tile', { selected: value === energy }]}
      onclick={() => select(energy)}
    >
      <EnergyIcon {energy} size={44} />
      <span>{t.energy.label[energy]}</span>
    </button>
  {/each}
</div>

<style>
  .picker {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }

  .tile {
    min-height: calc(var(--touch-min) * 2);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-2);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
    cursor: pointer;
    transition: border-color var(--duration-fast) var(--easing-soft);
  }

  .tile.selected {
    border: 2px solid var(--color-accent-main);
    color: var(--color-text-main);
  }
</style>
