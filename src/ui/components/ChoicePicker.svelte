<script lang="ts" generics="T extends string">
  // Choix d'une option parmi quelques-unes, en pastilles (ex. Animations réduites : Auto / Oui / Non).
  interface Props {
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    onchange: (value: T) => void;
  }

  let { label, options, value, onchange }: Props = $props();
</script>

<div class="choices" role="radiogroup" aria-label={label}>
  {#each options as option (option.value)}
    <button
      type="button"
      role="radio"
      aria-checked={value === option.value}
      class={['choice', { selected: value === option.value }]}
      onclick={() => onchange(option.value)}
    >
      {option.label}
    </button>
  {/each}
</div>

<style>
  .choices {
    display: flex;
    gap: var(--space-2);
  }

  .choice {
    flex: 1;
    min-height: var(--touch-min);
    padding: 0 var(--space-2);
    border-radius: var(--radius-pill);
    border: 1px solid var(--color-border-subtle);
    background: var(--color-button-secondary-bg);
    color: var(--color-text-sub);
    font-size: var(--font-size-body);
    cursor: pointer;
  }

  .choice.selected {
    border: 2px solid var(--color-accent-main);
    color: var(--color-text-main);
  }
</style>
