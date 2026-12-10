<script lang="ts">
  // Choix de la durée estimée : puces « 5 min », « 10 min », « 25 min », « Pas de durée ».
  import type { DurationMin } from '../../core/models';
  import { t } from '../../i18n';

  interface Props {
    value: DurationMin | null;
    label: string;
  }

  let { value = $bindable(), label }: Props = $props();

  const options: (DurationMin | null)[] = [5, 10, 25, null];
</script>

<div class="chips" role="radiogroup" aria-label={label}>
  {#each options as option (option ?? 'none')}
    <button
      type="button"
      role="radio"
      aria-checked={value === option}
      class={['chip', { selected: value === option }]}
      onclick={() => (value = option)}
    >
      {option === null ? t.questEditor.noDuration : t.questEditor.durationChip(option)}
    </button>
  {/each}
</div>

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .chip {
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    border-radius: var(--radius-pill);
    border: 1px solid var(--color-border-subtle);
    background: var(--color-button-secondary-bg);
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
    cursor: pointer;
  }

  .chip.selected {
    border: 2px solid var(--color-accent-main);
    color: var(--color-text-main);
  }
</style>
