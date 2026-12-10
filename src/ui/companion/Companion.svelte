<script lang="ts">
  // Compagnon dans une humeur donnée. Les couleurs viennent du dessin, pas du thème.
  import type { CompanionId, CompanionMood } from '../../core/models';
  import { t } from '../../i18n';
  import { companionUrl } from '../assets';

  interface Props {
    companion: CompanionId;
    mood?: CompanionMood;
    /** header : tuile de l'en-tête ; card : dans une carte ; large : réglages. */
    size?: 'header' | 'card' | 'large';
    /** Décoratif (déjà décrit à côté) : masqué aux lecteurs d'écran. */
    decorative?: boolean;
  }

  let { companion, mood = 'neutral', size = 'card', decorative = false }: Props = $props();
</script>

{#if size === 'header'}
  <span class="tile">
    <img
      class="header"
      src={companionUrl(companion, mood)}
      alt={decorative ? '' : t.header.companionAlt}
    />
  </span>
{:else}
  <img
    class={size}
    src={companionUrl(companion, mood)}
    alt={decorative ? '' : t.companions.name[companion]}
  />
{/if}

<style>
  .tile {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--companion-header-size);
    height: var(--companion-header-size);
    border-radius: var(--radius-tile);
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    flex-shrink: 0;
  }

  .header {
    width: 85%;
    height: 85%;
  }

  .card {
    width: var(--companion-card-size);
    height: var(--companion-card-size);
  }

  .large {
    width: calc(var(--companion-card-size) * 1.6);
    height: calc(var(--companion-card-size) * 1.6);
  }
</style>
