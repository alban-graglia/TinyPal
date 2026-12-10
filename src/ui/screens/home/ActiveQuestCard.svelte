<script lang="ts">
  // 03 · Quête active : en 3 secondes, savoir quelle est la prochaine micro-étape, et la valider d'un tap.
  import { fade, fly } from 'svelte/transition';
  import type { Quest } from '../../../core/models';
  import { currentStep, stepProgress } from '../../../core/rules';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import QuestMeta from '../../components/QuestMeta.svelte';
  import { motionScale } from '../../motion';

  interface Props {
    quest: Quest;
    /** Une validation est en cours : boutons inactifs (évite le double tap). */
    busy: boolean;
    onValidate: (stepId: string) => void;
    onFinish: () => void;
  }

  let { quest, busy, onValidate, onFinish }: Props = $props();

  const step = $derived(currentStep(quest));
  const progress = $derived(stepProgress(quest));

  // La micro-étape validée se « dépose » vers le haut, la suivante arrive du bas (simple fondu en animations réduites).
  const leave = (node: Element) => fly(node, { y: -24 * motionScale(), duration: 250 });
  const enter = (node: Element) => fly(node, { y: 24 * motionScale(), duration: 250, delay: 120 });
</script>

<Card>
  <QuestMeta energy={quest.energy} durationMin={quest.durationMin} />
  <div class="titles">
    <h1>{quest.title}</h1>
    {#if progress}
      <p class="caption">{t.activeQuest.stepOf(progress.current, progress.total)}</p>
    {/if}
  </div>

  <Card inner>
    <div class="step-zone">
      {#key step?.id ?? 'none'}
        <p class="step" in:enter out:leave>
          {step ? step.text : quest.title}
        </p>
      {/key}
    </div>
    {#if step}
      <Button full disabled={busy} onclick={() => onValidate(step.id)}>{t.activeQuest.validateStep}</Button>
    {:else}
      <div in:fade={{ duration: 200 }}>
        <Button full disabled={busy} onclick={onFinish}>{t.activeQuest.finishQuest}</Button>
      </div>
    {/if}
  </Card>
</Card>

<style>
  .titles {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  h1 {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    overflow-wrap: anywhere;
  }

  .caption {
    font-size: var(--font-size-caption);
    color: var(--color-text-sub);
  }

  /* Les deux étapes (celle qui part, celle qui arrive) se superposent pendant l'animation. */
  .step-zone {
    display: grid;
    min-height: 9rem;
    align-items: center;
    overflow: hidden;
  }

  .step {
    grid-area: 1 / 1;
    text-align: center;
    font-size: var(--font-size-body);
    overflow-wrap: anywhere;
  }
</style>
