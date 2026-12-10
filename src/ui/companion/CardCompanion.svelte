<script lang="ts">
  // Compagnon en haut d'une carte, avec sa bulle au-dessus (queue en bas vers le compagnon).
  // La bulle chevauche le bord de la carte sans la pousser, comme sur les maquettes 01 et 02.
  import type { CompanionId, CompanionMood } from '../../core/models';
  import Bubble from '../components/Bubble.svelte';
  import Companion from './Companion.svelte';

  interface Props {
    companion: CompanionId;
    mood: CompanionMood;
    bubble?: string | null;
    bubbleDuration?: number;
    onBubbleDismiss?: () => void;
  }

  let { companion, mood, bubble = null, bubbleDuration = 4000, onBubbleDismiss }: Props = $props();
</script>

<div class="wrap">
  <div class="bubble">
    <Bubble text={bubble} tail="down" duration={bubbleDuration} onDismiss={onBubbleDismiss} />
  </div>
  <Companion {companion} {mood} size="card" decorative />
</div>

<style>
  .wrap {
    position: relative;
    display: flex;
    justify-content: center;
  }

  .bubble {
    position: absolute;
    bottom: calc(100% - var(--space-2));
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    max-width: min(22rem, 80vw);
    z-index: 2;
  }
</style>
