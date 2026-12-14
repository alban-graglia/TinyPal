<script lang="ts">
  /**
   * Champ de texte d'une seule ligne, fait avec une zone de texte (textarea) plutôt qu'un <input>.
   * Pourquoi : sur Android, Chrome affiche au-dessus du clavier sa barre de remplissage automatique
   * (clé, carte bancaire, adresse) sur les <input>, et aucun réglage ne permet de la retirer ;
   * il ne l'affiche pas sur les zones de texte.
   * Comportement d'un champ d'une ligne : Entrée valide le formulaire (pas de saut de ligne),
   * un texte collé sur plusieurs lignes est remis sur une ligne. Un texte long passe à la ligne à l'écran.
   */
  import type { HTMLTextareaAttributes } from 'svelte/elements';

  interface Props extends Omit<HTMLTextareaAttributes, 'value' | 'rows' | 'oninput' | 'onkeydown'> {
    value: string;
    /** L'élément, pour lui donner le focus. */
    element?: HTMLTextAreaElement;
  }

  let { value = $bindable(''), element = $bindable(), ...rest }: Props = $props();

  /** Navigateurs qui ne savent pas ajuster seuls la hauteur au texte (field-sizing). */
  const needsAutoHeight = typeof CSS !== 'undefined' && !CSS.supports('field-sizing', 'content');

  function fitHeight() {
    if (!needsAutoHeight || !element) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }

  $effect(() => {
    void value;
    fitHeight();
  });

  function oninput(event: Event & { currentTarget: HTMLTextAreaElement }) {
    const field = event.currentTarget;
    const oneLine = field.value.replace(/[\r\n]+/g, ' ');
    if (oneLine !== field.value) field.value = oneLine;
    value = oneLine;
  }

  function onkeydown(event: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
    if (event.key !== 'Enter' || event.isComposing) return;
    // Comme dans un champ d'une ligne : Entrée valide le formulaire.
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }
</script>

<textarea bind:this={element} {value} rows="1" {oninput} {onkeydown} {...rest}></textarea>

<style>
  textarea {
    display: block;
    width: 100%;
    min-height: var(--touch-min);
    /* Texte centré verticalement dans les 48 px, comme un champ d'une ligne. */
    padding: calc((var(--touch-min) - 1lh) / 2 - 1px) var(--space-3);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    font-size: var(--font-size-body);
    resize: none;
    overflow: hidden;
    field-sizing: content;
    overflow-wrap: anywhere;
  }

  textarea::placeholder {
    color: var(--color-text-sub);
  }

  textarea:focus-visible {
    outline: 2px solid var(--color-accent-main);
    outline-offset: 0;
  }
</style>
