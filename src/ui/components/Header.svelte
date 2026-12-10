<script lang="ts">
  // En-tête commun : compagnon (ouvre les réglages), niveau et barre d'XP à gauche ;
  // bouton Tiroir à droite, sans compteur.
  import type { CompanionId, CompanionMood } from '../../core/models';
  import { t } from '../../i18n';
  import Companion from '../companion/Companion.svelte';
  import Button from './Button.svelte';
  import LevelProgress from './LevelProgress.svelte';

  interface Props {
    companion: CompanionId;
    mood: CompanionMood;
    xpTotal: number;
    onDrawer: () => void;
    onCompanion: () => void;
  }

  let { companion, mood, xpTotal, onDrawer, onCompanion }: Props = $props();
</script>

<header class="header">
  <div class="left">
    <button type="button" class="companion" onclick={onCompanion} aria-label={t.header.openSettings}>
      <Companion {companion} {mood} size="header" decorative />
    </button>
    <LevelProgress {xpTotal} />
  </div>
  <Button variant="outline" onclick={onDrawer}>{t.header.drawer}</Button>
</header>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .left {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex: 1;
    min-width: 0;
  }

  .companion {
    background: none;
    border: none;
    padding: 0;
    border-radius: var(--radius-tile);
    cursor: pointer;
    transition: transform var(--duration-fast) var(--easing-soft);
  }

  .companion:active {
    transform: scale(calc(1 - 0.05 * var(--motion-scale)));
  }
</style>
