<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** inner : carte dans une carte (zone de la micro-étape, proposition du tirage). */
    inner?: boolean;
    children: Snippet;
  }

  let { inner = false, children }: Props = $props();
</script>

<div class={['card', { inner }]}>
  {@render children()}
</div>

<style>
  .card {
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .inner {
    background: var(--color-button-secondary-bg);
  }
</style>
