<script lang="ts">
  // Accueil : choisit l'état à afficher (01, 02, 03 ou 04) et relie les boutons aux actions.
  import { onDestroy } from 'svelte';
  import { go } from '../../../app/navigation.svelte';
  import { focusOrigin, rewardsForFinish, rewardsForStep } from '../../../app/feedback';
  import { feedback } from '../../../app/rewards';
  import { store } from '../../../app/store.svelte';
  import type { CompanionMood } from '../../../core/models';
  import { t } from '../../../i18n';
  import ScreenLayout from '../ScreenLayout.svelte';
  import ActiveQuestCard from './ActiveQuestCard.svelte';
  import FirstUseCard from './FirstUseCard.svelte';
  import NoQuestCard from './NoQuestCard.svelte';
  import QuestFinishedCard from './QuestFinishedCard.svelte';

  /** Délai avant le retour automatique de l'écran 04 vers l'écran 02. */
  const FINISHED_SCREEN_MS = 8000;

  // Écran 04 en cours d'affichage (après la fin d'une quête).
  let finished = $state<{ xpGained: number } | null>(null);
  let headerBubble = $state<string | null>(null);
  /** Le compagnon est content juste après une validation. */
  let happy = $state(false);
  let busy = $state(false);
  let finishedTimer: ReturnType<typeof setTimeout> | undefined;

  const mode = $derived(
    finished
      ? 'finished'
      : !store.settings.onboardingDone
        ? 'firstUse'
        : store.activeQuest
          ? 'active'
          : 'noQuest',
  );

  const mood = $derived<CompanionMood>(
    mode === 'finished' ? 'celebrate' : mode === 'active' ? (happy ? 'happy' : 'focused') : 'neutral',
  );

  function showBubble(text: string) {
    headerBubble = text;
    happy = true;
  }

  function dismissBubble() {
    headerBubble = null;
    happy = false;
  }

  function showFinished(xpGained: number, levelReached: number | null) {
    finished = { xpGained };
    headerBubble = levelReached !== null ? t.questFinished.levelReached(levelReached) : null;
    clearTimeout(finishedTimer);
    finishedTimer = setTimeout(leaveFinished, FINISHED_SCREEN_MS);
  }

  function leaveFinished() {
    clearTimeout(finishedTimer);
    finished = null;
    dismissBubble();
  }

  onDestroy(() => clearTimeout(finishedTimer));

  async function validate(stepId: string) {
    const quest = store.activeQuest;
    if (!quest || busy) return;
    // Point de départ des étincelles : le bouton touché (lu avant qu’il ne soit désactivé).
    const origin = focusOrigin();
    busy = true;
    try {
      // On prépare l'affichage avant la relecture de la base (pas de passage visible par l'écran 02).
      await store.validateStep(quest.id, stepId, (result) => {
        if (!result.ok) return;
        const r = result.value;
        feedback.celebrate(rewardsForStep(r), origin);
        if (r.questCompleted) {
          // Dernière étape : pas de bulle d'étape, on enchaîne vers l'écran 04.
          showFinished(r.xpGained, r.levelReached);
        } else if (r.levelReached !== null) {
          showBubble(t.questFinished.levelReached(r.levelReached));
        } else if (r.critical) {
          showBubble(t.activeQuest.criticalBubble(r.xpGained));
        } else {
          showBubble(t.activeQuest.stepDoneBubble(r.stepNumber, r.xpGained, r.remainingSteps));
        }
      });
    } finally {
      busy = false;
    }
  }

  async function finish() {
    const quest = store.activeQuest;
    if (!quest || busy) return;
    const origin = focusOrigin();
    busy = true;
    try {
      await store.finishQuest(quest.id, (result) => {
        if (!result.ok) return;
        feedback.celebrate(rewardsForFinish(result.value.levelReached), origin);
        showFinished(result.value.xpGained, result.value.levelReached);
      });
    } finally {
      busy = false;
    }
  }

  async function setAside() {
    const quest = store.activeQuest;
    if (!quest || busy) return;
    dismissBubble();
    await store.setAside(quest.id);
  }

  function goFromFinished(screen: 'pick' | 'editor') {
    leaveFinished();
    go(screen);
  }
</script>

<ScreenLayout {mood} current="home" {headerBubble} onHeaderBubbleDismiss={dismissBubble}>
  {#if mode === 'finished' && finished}
    <QuestFinishedCard
      companion={store.companion}
      xpGained={finished.xpGained}
      todayCount={store.questsDoneToday()}
      onPick={() => goFromFinished('pick')}
      onCreate={() => goFromFinished('editor')}
    />
  {:else if mode === 'firstUse'}
    <FirstUseCard companion={store.companion} onCreate={() => go('editor')} />
  {:else if mode === 'active' && store.activeQuest}
    <ActiveQuestCard quest={store.activeQuest} {busy} onValidate={validate} onFinish={finish} />
  {:else}
    <NoQuestCard
      companion={store.companion}
      reserveEmpty={store.reserveCount === 0}
      onPick={() => go('pick')}
      onCreate={() => go('editor')}
    />
  {/if}

  {#snippet below()}
    {#if mode === 'active'}
      <button type="button" class="link" onclick={setAside} disabled={busy}>
        {t.activeQuest.setAside}
      </button>
    {/if}
  {/snippet}
</ScreenLayout>

<style>
  /* Lien discret sous la carte, mais zone tactile de 48 px. */
  .link {
    align-self: center;
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    background: none;
    border: none;
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
</style>
