<script lang="ts" module>
  export interface SheetAction {
    label: string;
    /** Le bouton principal (bleu) ; les autres sont secondaires. */
    primary?: boolean;
    run: () => void;
  }
</script>

<script lang="ts">
  // Feuille d'actions : un panneau qui monte du bas de l'écran, avec quelques gros boutons.
  // Se ferme avec « Fermer », un tap à côté, ou la touche Échap.
  import { fade, fly } from 'svelte/transition';
  import { t } from '../../i18n';
  import { motionScale } from '../motion';
  import Button from './Button.svelte';

  interface Props {
    /** Titre de la feuille (ex. le titre de la quête) ; null : feuille fermée. */
    title: string | null;
    actions: SheetAction[];
    onClose: () => void;
  }

  let { title, actions, onClose }: Props = $props();

  function focusFirst(node: HTMLElement) {
    node.querySelector<HTMLButtonElement>('button')?.focus();
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && title !== null) onClose();
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if title !== null}
  <div class="backdrop" transition:fade={{ duration: 150 }}>
    <button class="outside" aria-label={t.common.close} tabindex="-1" onclick={onClose}></button>
    <div
      class="sheet"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      use:focusFirst
      transition:fly={{ y: 40 * motionScale(), duration: 200 }}
    >
      <p class="title">{title}</p>
      {#each actions as action (action.label)}
        <Button variant={action.primary ? 'primary' : 'secondary'} full onclick={action.run}>
          {action.label}
        </Button>
      {/each}
      <button class="close" onclick={onClose}>{t.common.close}</button>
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

  .outside {
    position: absolute;
    inset: 0;
    background: none;
    border: none;
    cursor: default;
  }

  .sheet {
    position: relative;
    width: 100%;
    max-width: 432px;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
  }

  .title {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    margin-bottom: var(--space-2);
    overflow-wrap: anywhere;
    /* Une idée du vide-cerveau garde ses sauts de ligne. */
    white-space: pre-line;
  }

  .close {
    min-height: var(--touch-min);
    background: none;
    border: none;
    color: var(--color-text-sub);
    font-size: var(--font-size-body);
    cursor: pointer;
  }
</style>
