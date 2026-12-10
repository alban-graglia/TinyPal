<script lang="ts">
  // 09b · Choix du compagnon : grand aperçu, « Valider », puis les trois compagnons.
  // Le choix est gratuit et modifiable à tout moment ; l'XP ne change pas.
  import type { CompanionId, CompanionMood } from '../../../core/models';
  import { t } from '../../../i18n';
  import { COMPANIONS, companionUrl } from '../../assets';
  import Companion from '../../companion/Companion.svelte';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';

  interface Props {
    current: CompanionId;
    onValidate: (companion: CompanionId) => void;
  }

  let { current, onValidate }: Props = $props();

  // Valeur de départ seulement : l’aperçu suit ensuite les taps.
  // svelte-ignore state_referenced_locally
  let previewed = $state<CompanionId>(current);
  let mood = $state<CompanionMood>('neutral');
  let validating = $state(false);

  function validate() {
    if (validating) return;
    validating = true;
    // Le compagnon est content d'être choisi, puis on revient aux réglages.
    mood = 'happy';
    setTimeout(() => onValidate(previewed), 600);
  }
</script>

<Card>
  <div class="preview">
    {#key previewed}
      <div class="jump">
        <Companion companion={previewed} {mood} size="large" decorative />
      </div>
    {/key}
    <p class="name" aria-live="polite">{t.companions.name[previewed]}</p>
  </div>
  <Button full disabled={validating} onclick={validate}>{t.settings.validate}</Button>

  <div class="tiles" role="radiogroup" aria-label={t.settings.changeCompanion}>
    {#each COMPANIONS as companion (companion)}
      <button
        type="button"
        role="radio"
        aria-checked={previewed === companion}
        class={['tile', { selected: previewed === companion }]}
        disabled={validating}
        onclick={() => (previewed = companion)}
      >
        <img src={companionUrl(companion, 'neutral')} alt="" />
        <span>{t.companions.name[companion]}</span>
      </button>
    {/each}
  </div>
</Card>

<style>
  .preview {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
  }

  .name {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }

  /* Petit saut quand l'aperçu change (aucun mouvement en animations réduites). */
  .jump {
    animation: jump var(--duration-reward) var(--easing-soft);
  }

  @keyframes jump {
    0%,
    100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(calc(-12px * var(--motion-scale)));
    }
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }

  .tile {
    min-height: var(--touch-min);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-2);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-tile);
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
    cursor: pointer;
  }

  /* Anneau d'accent autour du compagnon sélectionné. */
  .tile.selected {
    border-color: var(--color-accent-main);
    box-shadow: 0 0 0 2px var(--color-accent-main);
    color: var(--color-text-main);
  }

  .tile img {
    width: 100%;
    max-width: 80px;
    aspect-ratio: 1;
  }
</style>
