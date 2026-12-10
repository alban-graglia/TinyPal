<script lang="ts">
  // Fenêtre de confirmation : une question, un bouton principal (le choix par défaut) et un secondaire.
  import { fade } from 'svelte/transition';
  import Button from './Button.svelte';

  interface Props {
    open: boolean;
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  }

  let { open, message, confirmLabel, cancelLabel, onConfirm, onCancel }: Props = $props();

  // Le bouton principal reçoit le focus à l'ouverture (choix par défaut, accessible au clavier).
  function focusFirst(node: HTMLElement) {
    node.querySelector<HTMLButtonElement>('button')?.focus();
  }
</script>

{#if open}
  <div class="backdrop" transition:fade={{ duration: 150 }}>
    <div class="dialog" role="alertdialog" aria-modal="true" aria-label={message} use:focusFirst>
      <p>{message}</p>
      <Button full onclick={onConfirm}>{confirmLabel}</Button>
      <Button variant="secondary" full onclick={onCancel}>{cancelLabel}</Button>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding: var(--screen-padding);
    padding-bottom: calc(var(--screen-padding) + env(safe-area-inset-bottom));
    background: color-mix(in srgb, var(--color-bg-main) 75%, transparent);
  }

  .dialog {
    width: 100%;
    max-width: 432px;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-3) var(--space-3);
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
  }

  p {
    text-align: center;
    font-size: var(--font-size-body);
    margin-bottom: var(--space-2);
  }
</style>
