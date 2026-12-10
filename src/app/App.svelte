<script lang="ts">
  // Page d'aperçu provisoire (étapes 10 et 11) : essayer les composants avant les vrais écrans.
  // Elle sera remplacée par les vrais écrans à l'étape 12.
  import type { CompanionId, CompanionMood, Energy } from '../core/models';
  import { t } from '../i18n';
  import { COMPANIONS, MOODS } from '../ui/assets';
  import Companion from '../ui/companion/Companion.svelte';
  import BottomBar from '../ui/components/BottomBar.svelte';
  import Bubble from '../ui/components/Bubble.svelte';
  import Button from '../ui/components/Button.svelte';
  import Card from '../ui/components/Card.svelte';
  import EnergyPicker from '../ui/components/EnergyPicker.svelte';
  import Header from '../ui/components/Header.svelte';
  import QuestMeta from '../ui/components/QuestMeta.svelte';

  let xpTotal = $state(4750);
  let companion = $state<CompanionId>('racoon');
  let mood = $state<CompanionMood>('focused');
  let energy = $state<Energy>('normal');
  let bubbleDown = $state<string | null>(null);
  let bubbleUp = $state<string | null>(t.pickQuest.bubble);
  let current = $state<'home' | 'brainDump'>('home');
</script>

<main>
  <!-- En-tête et bulle collés : la queue de la bulle touche presque la tuile du compagnon. -->
  <div>
    <Header {companion} {mood} {xpTotal} onDrawer={() => {}} />
    <Bubble text={bubbleUp} tail="up" duration={0} onDismiss={() => (bubbleUp = null)} />
  </div>

  <h1>{t.preview.title}</h1>

  <Card>
    <h2>{t.preview.xp}</h2>
    <div class="row">
      <Button variant="secondary" onclick={() => (xpTotal += 25)}>{t.preview.addXp(25)}</Button>
      <Button variant="secondary" onclick={() => (xpTotal += 125)}>{t.preview.addXp(125)}</Button>
      <Button variant="secondary" onclick={() => (xpTotal += 300)}>{t.preview.addXp(300)}</Button>
    </div>
  </Card>

  <Card>
    <h2>{t.preview.buttons}</h2>
    <Button full>{t.activeQuest.validateStep}</Button>
    <Button variant="secondary" full>{t.pickQuest.redraw}</Button>
    <Button full disabled>{t.preview.disabled}</Button>
  </Card>

  <Card>
    <h2>{t.preview.bubble}</h2>
    <Bubble text={bubbleDown} onDismiss={() => (bubbleDown = null)} />
    <div class="row">
      <Button variant="secondary" onclick={() => (bubbleDown = t.activeQuest.stepDoneBubble(1, 25, 4))}>
        {t.preview.showBubbleDown}
      </Button>
      <Button variant="secondary" onclick={() => (bubbleUp = t.pickQuest.bubble)}>
        {t.preview.showBubbleUp}
      </Button>
    </div>
  </Card>

  <Card>
    <h2>{t.preview.energies}</h2>
    <p class="caption">{t.pickQuest.energyLabel}</p>
    <EnergyPicker bind:value={energy} label={t.pickQuest.energyLabel} />
    <Card inner>
      <QuestMeta {energy} durationMin={10} small />
    </Card>
    <QuestMeta {energy} durationMin={25} />
    <QuestMeta energy="low" durationMin={null} />
  </Card>

  <Card>
    <h2>{t.preview.companions}</h2>
    {#each COMPANIONS as c (c)}
      <div class="row">
        {#each MOODS as m (m)}
          <button class="mood" type="button" onclick={() => { companion = c; mood = m; }} aria-label={`${t.companions.name[c]} ${m}`}>
            <Companion companion={c} mood={m} size="header" decorative />
          </button>
        {/each}
      </div>
    {/each}
    <div class="center">
      <Companion {companion} {mood} size="card" />
    </div>
  </Card>

  <h2>{t.preview.bottomBar}</h2>
  <BottomBar
    {current}
    onBrainDump={() => (current = 'brainDump')}
    onHome={() => (current = 'home')}
  />
</main>

<style>
  main {
    max-width: 480px;
    margin: 0 auto;
    padding: var(--screen-padding);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  h1 {
    font-size: var(--font-size-screen-title);
  }

  h2 {
    font-size: var(--font-size-body);
    color: var(--color-text-sub);
  }

  .caption {
    font-size: var(--font-size-caption);
    color: var(--color-text-sub);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .center {
    display: flex;
    justify-content: center;
  }

  .mood {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
  }
</style>
