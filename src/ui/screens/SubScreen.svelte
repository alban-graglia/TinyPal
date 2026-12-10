<script lang="ts">
  // Écran plein « secondaire » (tiroir, réglages) : bouton retour en haut à gauche et titre.
  import type { Snippet } from 'svelte';
  import { t } from '../../i18n';

  interface Props {
    title: string;
    onBack: () => void;
    children: Snippet;
  }

  let { title, onBack, children }: Props = $props();
</script>

<div class="screen">
  <header class="top">
    <button class="back" aria-label={t.common.back} onclick={onBack}>←</button>
    <h1>{title}</h1>
  </header>
  {@render children()}
</div>

<style>
  .screen {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: calc(var(--screen-padding) + env(safe-area-inset-top)) var(--screen-padding)
      calc(var(--screen-padding) + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .back {
    width: var(--touch-min);
    height: var(--touch-min);
    flex-shrink: 0;
    background: none;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    color: var(--color-text-main);
    font-size: var(--font-size-quest-title);
    cursor: pointer;
  }

  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
  }
</style>
