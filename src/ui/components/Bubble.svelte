<script lang="ts">
  // Bulle du compagnon : message court (2 lignes maximum), disparaît seule après ~4 s ou au prochain tap.
  // La queue est fixe, le corps s'étire avec le texte (formes bubble-a / bubble-b).
  import { fade } from 'svelte/transition';

  interface Props {
    /** Texte affiché ; null = pas de bulle. */
    text: string | null;
    /** down : queue en bas au centre (bubble-a) ; up : queue en haut à gauche (bubble-b). */
    tail?: 'down' | 'up';
    /** Durée d'affichage en ms (0 = reste affichée jusqu'au prochain tap). */
    duration?: number;
    /** Appelé quand la bulle doit disparaître. */
    onDismiss?: () => void;
  }

  let { text, tail = 'down', duration = 4000, onDismiss }: Props = $props();

  $effect(() => {
    if (text === null) return;
    const timer = duration > 0 ? setTimeout(() => onDismiss?.(), duration) : undefined;
    // Le tap qui a fait apparaître la bulle ne doit pas la fermer : on écoute à partir du tap suivant.
    const dismissOnTap = () => onDismiss?.();
    const listen = setTimeout(() => window.addEventListener('pointerdown', dismissOnTap, { once: true }), 0);
    return () => {
      clearTimeout(timer);
      clearTimeout(listen);
      window.removeEventListener('pointerdown', dismissOnTap);
    };
  });
</script>

<div class="anchor" aria-live="polite">
  {#if text !== null}
    {#key text}
      <div class={['bubble', tail]} transition:fade={{ duration: 200 }}>
        <svg class="tail" viewBox="0 0 30 17" aria-hidden="true">
          <path d="M1 0 L15 15 L29 0" />
        </svg>
        <p>{text}</p>
      </div>
    {/key}
  {/if}
</div>

<style>
  .anchor {
    position: relative;
  }

  .bubble {
    position: relative;
    background: var(--color-bubble-bg);
    border: 2px solid var(--color-bubble-border);
    border-radius: var(--radius-bubble);
    color: var(--color-bubble-text);
    padding: var(--space-2) var(--space-3);
    font-size: var(--font-size-bubble);
    text-align: center;
    max-width: 22rem;
  }

  p {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .tail {
    position: absolute;
    width: 30px;
    height: 17px;
    fill: var(--color-bubble-bg);
    stroke: var(--color-bubble-border);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .down {
    margin-bottom: 15px;
  }

  .down .tail {
    left: 50%;
    bottom: -16px;
    transform: translateX(-50%);
  }

  /*
   * Queue en haut : elle pointe vers le centre de la tuile du compagnon de l'en-tête.
   * Comme sur la maquette 06, la bulle déborde un peu à gauche de la tuile
   * (--bubble-overhang) pour que la queue ne tombe pas dans le coin arrondi.
   */
  .up {
    --bubble-overhang: 12px;
    /* La queue dépasse de 16 px : la pointe arrive à 2 px sous l'élément du dessus. */
    margin-top: 18px;
    margin-left: calc(-1 * var(--bubble-overhang));
  }

  .up .tail {
    /* Centre de la queue = centre de la tuile ; 15px = moitié de la largeur de la queue. */
    left: calc(var(--companion-header-size) / 2 + var(--bubble-overhang) - 15px);
    top: -16px;
    transform: rotate(180deg);
  }
</style>
