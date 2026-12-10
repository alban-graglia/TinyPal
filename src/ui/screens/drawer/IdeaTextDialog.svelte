<script lang="ts">
  // « Modifier le texte » d'une idée : un seul champ, Enregistrer ou Annuler.
  import { fade } from 'svelte/transition';
  import { BRAINDUMP_TEXT_MAX } from '../../../core/rules';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';

  interface Props {
    /** Texte de départ ; null : fenêtre fermée. */
    initial: string | null;
    onSave: (text: string) => void;
    onCancel: () => void;
  }

  let { initial, onSave, onCancel }: Props = $props();

  let text = $state('');
  $effect(() => {
    if (initial !== null) text = initial;
  });

  function focusField(node: HTMLTextAreaElement) {
    node.focus();
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && initial !== null) onCancel();
  }}
/>

{#if initial !== null}
  <div class="backdrop" transition:fade={{ duration: 150 }}>
    <div class="dialog" role="dialog" aria-modal="true" aria-label={t.drawer.ideaEditText}>
    <form
      onsubmit={(e) => {
        e.preventDefault();
        if (text.trim() !== '') onSave(text);
      }}
    >
      <p class="title">{t.drawer.ideaEditText}</p>
      <textarea
        use:focusField
        bind:value={text}
        rows="4"
        maxlength={BRAINDUMP_TEXT_MAX}
        aria-label={t.drawer.ideaEditText}
      ></textarea>
      <Button type="submit" full disabled={text.trim() === ''}>{t.common.save}</Button>
      <Button variant="secondary" full onclick={onCancel}>{t.common.cancel}</Button>
    </form>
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
  }

  form {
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
    margin-bottom: var(--space-1);
  }

  textarea {
    width: 100%;
    min-height: 8.5rem;
    padding: var(--space-3);
    resize: none;
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }

  textarea:focus-visible {
    outline: 2px solid var(--color-accent-main);
    outline-offset: 0;
  }
</style>
