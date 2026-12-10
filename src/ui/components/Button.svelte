<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** primary : bleu plein ; secondary : gris ; outline : contour bleu (Tiroir). */
    variant?: 'primary' | 'secondary' | 'outline';
    disabled?: boolean;
    /** Prend toute la largeur disponible (boutons des cartes). */
    full?: boolean;
    type?: 'button' | 'submit';
    ariaLabel?: string;
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  }

  let {
    variant = 'primary',
    disabled = false,
    full = false,
    type = 'button',
    ariaLabel,
    onclick,
    children,
  }: Props = $props();
</script>

<button
  {type}
  class={['button', variant, { full }]}
  {disabled}
  aria-label={ariaLabel}
  {onclick}
>
  {@render children()}
</button>

<style>
  .button {
    min-height: var(--touch-min);
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-button);
    border: 1px solid transparent;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-regular);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    text-align: center;
    transition:
      transform var(--duration-fast) var(--easing-soft),
      filter var(--duration-fast) var(--easing-soft),
      opacity var(--duration-fast) var(--easing-soft);
  }

  .full {
    width: 100%;
  }

  .primary {
    background: var(--color-accent-main);
    color: var(--color-text-on-accent);
  }

  .secondary {
    background: var(--color-button-secondary-bg);
    border-color: var(--color-border-subtle);
    color: var(--color-text-main);
  }

  .outline {
    background: transparent;
    border-color: var(--color-accent-main);
    color: var(--color-text-main);
    border-radius: var(--radius-pill);
  }

  /* Appuyé : légère réduction (supprimée en animations réduites) et éclaircissement. */
  .button:active:not(:disabled) {
    transform: scale(calc(1 - 0.03 * var(--motion-scale)));
    filter: brightness(1.12);
  }

  .button:disabled {
    opacity: 0.45;
    cursor: default;
  }
</style>
