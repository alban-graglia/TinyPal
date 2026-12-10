<script lang="ts">
  // 04 · Quête terminée : célébrer, sans pression de continuer.
  import type { CompanionId } from '../../../core/models';
  import { t } from '../../../i18n';
  import CardCompanion from '../../companion/CardCompanion.svelte';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';

  interface Props {
    companion: CompanionId;
    /** XP gagnée avec la dernière validation (+125, +150 ou +100). */
    xpGained: number;
    /** Quêtes terminées aujourd'hui, celle-ci comprise. */
    todayCount: number;
    onPick: () => void;
    onCreate: () => void;
  }

  let { companion, xpGained, todayCount, onPick, onCreate }: Props = $props();
</script>

<Card>
  <div class="body">
    <CardCompanion {companion} mood="celebrate" />
    <h1>{t.questFinished.title}</h1>
    <p>{t.questFinished.subtitle}</p>
    <p class="xp">{t.common.xp(xpGained)}</p>
    {#if todayCount >= 2}
      <p class="today">{t.questFinished.todayCount(todayCount)}</p>
    {/if}
  </div>
  <Button full onclick={onPick}>{t.questFinished.pickNew}</Button>
  <Button variant="secondary" full onclick={onCreate}>{t.questFinished.create}</Button>
</Card>

<style>
  .body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    text-align: center;
    padding-bottom: var(--space-3);
  }

  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    margin: var(--space-3) 0 var(--space-1);
  }

  p {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  .xp {
    color: var(--color-accent-reward);
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-bold);
  }
</style>
