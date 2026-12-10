<script lang="ts">
  // Barre du bas : le bouton bleu plein indique l'écran où l'on se trouve.
  import { t } from '../../i18n';
  import Button from './Button.svelte';

  interface Props {
    /** Écran courant (null : aucun des deux). */
    current: 'home' | 'brainDump' | null;
    onBrainDump: () => void;
    onHome: () => void;
  }

  let { current, onBrainDump, onHome }: Props = $props();
</script>

<nav class="bar">
  <Button variant={current === 'brainDump' ? 'primary' : 'secondary'} full onclick={onBrainDump}>
    {t.bottomBar.brainDump}
  </Button>
  <Button variant={current === 'home' ? 'primary' : 'secondary'} full onclick={onHome}>
    {t.bottomBar.home}
  </Button>
</nav>

<style>
  .bar {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }

  .bar :global(.button) {
    min-height: calc(var(--touch-min) + var(--space-2));
  }
</style>
