<script lang="ts">
  // 02 · Aucune quête active : inviter doucement à en piocher une, sans pression.
  import type { CompanionId } from '../../../core/models';
  import { t } from '../../../i18n';
  import CardCompanion from '../../companion/CardCompanion.svelte';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';

  interface Props {
    companion: CompanionId;
    /** La réserve est vide : un seul bouton « Créer une quête ». */
    reserveEmpty: boolean;
    onPick: () => void;
    onCreate: () => void;
  }

  let { companion, reserveEmpty, onPick, onCreate }: Props = $props();

  // Une phrase d'encouragement au hasard à chaque arrivée sur l'écran.
  const phrases = t.noQuest.bubbles;
  let bubble = $state<string | null>(phrases[Math.floor(Math.random() * phrases.length)] ?? null);
</script>

<Card>
  <div class="body">
    <CardCompanion {companion} mood="neutral" {bubble} onBubbleDismiss={() => (bubble = null)} />
    <h1>{t.noQuest.title}</h1>
    <p>{reserveEmpty ? t.noQuest.emptyReserveSubtitle : t.noQuest.subtitle}</p>
  </div>
  {#if reserveEmpty}
    <Button full onclick={onCreate}>{t.noQuest.emptyReserveCreate}</Button>
  {:else}
    <Button full onclick={onPick}>{t.noQuest.pick}</Button>
    <Button variant="secondary" full onclick={onCreate}>{t.noQuest.create}</Button>
  {/if}
</Card>

<style>
  .body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    text-align: center;
    padding-bottom: var(--space-3);
  }

  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    margin-top: var(--space-3);
  }

  p {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }
</style>
