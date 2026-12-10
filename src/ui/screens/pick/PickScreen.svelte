<script lang="ts">
  // 06 · Tirage : lever la paralysie du choix. L'énergie du moment filtre, le hasard décide.
  import { go } from '../../../app/navigation.svelte';
  import { store } from '../../../app/store.svelte';
  import { showToast } from '../../../app/toast.svelte';
  import type { Energy, Quest } from '../../../core/models';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import EnergyPicker from '../../components/EnergyPicker.svelte';
  import QuestMeta from '../../components/QuestMeta.svelte';
  import { motionScale } from '../../motion';
  import ScreenLayout from '../ScreenLayout.svelte';

  let energy = $state<Energy>('normal');
  let proposal = $state<Quest | null>(null);
  let candidateCount = $state(0);
  /** Change à chaque tirage : relance l'animation de retournement même si la même quête ressort. */
  let drawNumber = $state(0);
  let headerBubble = $state<string | null>(t.pickQuest.bubble);
  let busy = $state(false);

  function draw(lastProposedId: string | null) {
    const result = store.draw(energy, lastProposedId);
    proposal = result.quest;
    candidateCount = result.candidateCount;
    drawNumber++;
  }

  // Premier tirage à l'arrivée sur l'écran (énergie « Mode normal » par défaut).
  draw(null);

  function changeEnergy() {
    // Changer d'énergie retire immédiatement la proposition et en pioche une nouvelle.
    draw(proposal?.id ?? null);
  }

  async function select() {
    if (!proposal || busy) return;
    busy = true;
    try {
      const result = await store.startQuest(proposal.id);
      if (!result.ok) return;
      if (result.value.previousActiveId) showToast(t.pickQuest.otherQuestInReserve);
      go('home');
    } finally {
      busy = false;
    }
  }

  // La carte « retourne » rapidement (200 ms) ; simple fondu en animations réduites.
  function flip(_node: Element) {
    const scale = motionScale();
    return {
      duration: 200,
      css: (progress: number) =>
        `transform: perspective(600px) rotateY(${(1 - progress) * 90 * scale}deg); opacity: ${progress};`,
    };
  }
</script>

<ScreenLayout mood="neutral" current="home" {headerBubble} onHeaderBubbleDismiss={() => (headerBubble = null)}>
  <Card>
    <p class="label">{t.pickQuest.energyLabel}</p>
    <EnergyPicker bind:value={energy} label={t.pickQuest.energyLabel} onchange={changeEnergy} />

    {#key drawNumber}
      <div in:flip>
        <Card inner>
          {#if proposal}
            <QuestMeta energy={proposal.energy} durationMin={proposal.durationMin} small />
            <h1>{proposal.title}</h1>
            <Button full disabled={busy} onclick={select}>{t.pickQuest.select}</Button>
            {#if candidateCount > 1}
              <Button variant="secondary" full disabled={busy} onclick={() => draw(proposal?.id ?? null)}>
                {t.pickQuest.redraw}
              </Button>
            {/if}
          {:else}
            <p class="empty">{t.pickQuest.nothingForEnergy}</p>
            <Button full onclick={() => go('editor')}>{t.pickQuest.createQuest}</Button>
          {/if}
        </Card>
      </div>
    {/key}
  </Card>
</ScreenLayout>

<style>
  .label {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  h1 {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    text-align: center;
    padding: var(--space-4) var(--space-2);
    overflow-wrap: anywhere;
  }

  .empty {
    text-align: center;
    color: var(--color-text-sub);
    padding: var(--space-4) var(--space-2);
  }
</style>
