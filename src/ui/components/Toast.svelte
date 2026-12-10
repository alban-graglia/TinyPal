<script lang="ts">
  // Message temporaire affiché au-dessus de la barre du bas.
  import { fade } from 'svelte/transition';

  interface Props {
    text: string | null;
    actionLabel?: string;
    onAction?: () => void;
  }

  let { text, actionLabel, onAction }: Props = $props();
</script>

<div class="zone" aria-live="polite">
  {#if text !== null}
    {#key text}
      <div class="toast" transition:fade={{ duration: 200 }}>
        <span>{text}</span>
        {#if actionLabel && onAction}
          <button type="button" onclick={onAction}>{actionLabel}</button>
        {/if}
      </div>
    {/key}
  {/if}
</div>

<style>
  .zone {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(var(--touch-min) + var(--space-2) + var(--space-5) + env(safe-area-inset-bottom));
    display: flex;
    justify-content: center;
    padding: 0 var(--screen-padding);
    pointer-events: none;
    z-index: 10;
  }

  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    max-width: 432px;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
    min-height: var(--touch-min);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    color: var(--color-text-main);
    font-size: var(--font-size-caption);
  }

  button {
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    background: none;
    border: none;
    color: var(--color-accent-main);
    font-weight: var(--font-weight-bold);
    cursor: pointer;
  }
</style>
