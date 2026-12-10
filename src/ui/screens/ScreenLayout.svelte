<script lang="ts">
  // Structure commune des écrans : en-tête, bulle de l'en-tête, carte centrale, barre du bas.
  import type { Snippet } from 'svelte';
  import { go } from '../../app/navigation.svelte';
  import { store } from '../../app/store.svelte';
  import type { CompanionMood } from '../../core/models';
  import BottomBar from '../components/BottomBar.svelte';
  import Bubble from '../components/Bubble.svelte';
  import Header from '../components/Header.svelte';

  interface Props {
    mood: CompanionMood;
    /** Bouton bleu de la barre du bas. */
    current: 'home' | 'brainDump' | null;
    /** Bulle qui sort du compagnon de l'en-tête (null : aucune). */
    headerBubble?: string | null;
    onHeaderBubbleDismiss?: () => void;
    /** Ce qui s'affiche sous la carte (ex. lien « Mettre cette quête de côté »). */
    below?: Snippet;
    children: Snippet;
  }

  let { mood, current, headerBubble = null, onHeaderBubbleDismiss, below, children }: Props = $props();
</script>

<div class="screen">
  <div class="top">
    <Header
      companion={store.companion}
      {mood}
      xpTotal={store.xpTotal}
      onDrawer={() => go('drawer')}
      onCompanion={() => go('settings')}
    />
    <div class="header-bubble">
      <Bubble text={headerBubble} tail="up" onDismiss={onHeaderBubbleDismiss} />
    </div>
  </div>

  <main class="content">
    <div class="center">
      {@render children()}
      {#if below}{@render below()}{/if}
    </div>
  </main>

  <BottomBar {current} onBrainDump={() => go('brainDump')} onHome={() => go('home')} />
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
    gap: var(--space-4);
  }

  .top {
    position: relative;
  }

  /* La bulle de l'en-tête flotte par-dessus l'écran, sans pousser la carte. */
  .header-bubble {
    position: absolute;
    top: 100%;
    left: 0;
    right: var(--space-4);
    z-index: 2;
  }

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .center {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
