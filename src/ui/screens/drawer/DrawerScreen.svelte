<script lang="ts" module>
  // L'onglet ouvert est gardé quand on revient au tiroir (ex. après « Transformer en quête »).
  let lastTab: 'quests' | 'ideas' = 'quests';
</script>

<script lang="ts">
  // 08 · Tiroir : retrouver ce qu'on a mis de côté, sans que ça ressemble à une liste de retards.
  // Pas de compteur, pas de rouge : des listes calmes, et une feuille d'actions au tap.
  import { go, goBack, nav } from '../../../app/navigation.svelte';
  import { store } from '../../../app/store.svelte';
  import { showToast } from '../../../app/toast.svelte';
  import type { BrainDump, Quest } from '../../../core/models';
  import { t } from '../../../i18n';
  import ActionSheet, { type SheetAction } from '../../components/ActionSheet.svelte';
  import ConfirmDialog from '../../components/ConfirmDialog.svelte';
  import EnergyIcon from '../../components/EnergyIcon.svelte';
  import { relativeDay } from '../../relativeDay';
  import IdeaTextDialog from './IdeaTextDialog.svelte';

  let tab = $state<'quests' | 'ideas'>(lastTab);
  $effect(() => {
    lastTab = tab;
  });

  const newestFirst = (a: string, b: string) => b.localeCompare(a);

  // En réserve d'abord, puis mises de côté ; les plus récentes en haut.
  const waiting = $derived([
    ...store.quests.filter((q) => q.status === 'reserve').sort((a, b) => newestFirst(a.createdAt, b.createdAt)),
    ...store.quests.filter((q) => q.status === 'aside').sort((a, b) => newestFirst(a.createdAt, b.createdAt)),
  ]);
  const done = $derived(
    store.quests
      .filter((q) => q.status === 'done')
      .sort((a, b) => newestFirst(a.completedAt ?? a.createdAt, b.completedAt ?? b.createdAt)),
  );
  const archivedQuests = $derived(store.quests.filter((q) => q.status === 'archived'));
  const ideas = $derived(
    store.brainDumps.filter((i) => i.state === 'inbox').sort((a, b) => newestFirst(a.createdAt, b.createdAt)),
  );
  const archivedIdeas = $derived(
    store.brainDumps.filter((i) => i.state === 'archived').sort((a, b) => newestFirst(a.createdAt, b.createdAt)),
  );

  type Selected = { kind: 'quest'; quest: Quest } | { kind: 'idea'; idea: BrainDump };
  let selected = $state<Selected | null>(null);
  let toDelete = $state<Selected | null>(null);
  let editingIdea = $state<BrainDump | null>(null);

  function close() {
    selected = null;
  }

  /** Enchaîne : ferme la feuille, puis lance l'action. */
  function act(run: () => unknown): () => void {
    return () => {
      close();
      void run();
    };
  }

  async function startQuest(quest: Quest) {
    const result = await store.startQuest(quest.id);
    if (!result.ok) return;
    if (result.value.previousActiveId) showToast(t.pickQuest.otherQuestInReserve);
    go('home');
  }

  async function archiveQuest(quest: Quest) {
    const before = $state.snapshot(quest);
    const result = await store.setQuestStatus(quest.id, 'archived');
    if (!result.ok) return;
    showToast(t.drawer.archived, {
      action: { label: t.common.undo, run: () => void store.undoArchiveQuest(before) },
    });
  }

  async function archiveIdea(idea: BrainDump) {
    const result = await store.setIdeaArchived(idea.id, true);
    if (!result.ok) return;
    showToast(t.drawer.archived, {
      action: { label: t.common.undo, run: () => void store.setIdeaArchived(idea.id, false) },
    });
  }

  function questActions(quest: Quest): SheetAction[] {
    switch (quest.status) {
      case 'reserve':
      case 'aside':
        return [
          { label: t.drawer.actionStart, primary: true, run: act(() => startQuest(quest)) },
          { label: t.drawer.actionEdit, run: act(() => go('editor', { questId: quest.id })) },
          quest.status === 'reserve'
            ? { label: t.drawer.actionSetAside, run: act(() => store.setQuestStatus(quest.id, 'aside')) }
            : { label: t.drawer.actionBackToReserve, run: act(() => store.setQuestStatus(quest.id, 'reserve')) },
          { label: t.drawer.actionArchive, run: act(() => archiveQuest(quest)) },
        ];
      case 'done':
        return [
          { label: t.drawer.actionBackToReserve, primary: true, run: act(() => store.setQuestStatus(quest.id, 'reserve')) },
          { label: t.drawer.actionArchive, run: act(() => archiveQuest(quest)) },
        ];
      case 'archived':
        return [
          { label: t.drawer.actionBackToReserve, primary: true, run: act(() => store.setQuestStatus(quest.id, 'reserve')) },
          { label: t.drawer.deleteForGood, run: act(() => (toDelete = { kind: 'quest', quest })) },
        ];
      default:
        return [];
    }
  }

  function ideaActions(idea: BrainDump): SheetAction[] {
    if (idea.state === 'archived') {
      return [
        { label: t.drawer.ideaUnarchive, primary: true, run: act(() => store.setIdeaArchived(idea.id, false)) },
        { label: t.drawer.deleteForGood, run: act(() => (toDelete = { kind: 'idea', idea })) },
      ];
    }
    return [
      { label: t.drawer.ideaTurnIntoQuest, primary: true, run: act(() => go('editor', { ideaId: idea.id })) },
      { label: t.drawer.ideaEditText, run: act(() => (editingIdea = idea)) },
      { label: t.drawer.actionArchive, run: act(() => archiveIdea(idea)) },
    ];
  }

  const sheetTitle = $derived(
    selected === null ? null : selected.kind === 'quest' ? selected.quest.title : selected.idea.text,
  );
  const sheetActions = $derived(
    selected === null ? [] : selected.kind === 'quest' ? questActions(selected.quest) : ideaActions(selected.idea),
  );

  async function confirmDelete() {
    const target = toDelete;
    toDelete = null;
    if (!target) return;
    if (target.kind === 'quest') await store.deleteQuestForGood(target.quest.id);
    else await store.deleteIdeaForGood(target.idea.id);
  }

  async function saveIdeaText(text: string) {
    const idea = editingIdea;
    editingIdea = null;
    if (idea) await store.updateIdeaText(idea.id, text);
  }

  function back() {
    // Après un passage par l'éditeur, le retour ramène à l'accueil plutôt qu'à l'éditeur.
    if (nav.previous === 'editor') go('home');
    else goBack();
  }
</script>

{#snippet questItem(quest: Quest, detail: string | null)}
  <li>
    <button class="item" onclick={() => (selected = { kind: 'quest', quest })}>
      <EnergyIcon energy={quest.energy} size={28} />
      <span class="item-text">
        <span class="item-title">{quest.title}</span>
        {#if detail !== null}<span class="item-detail">{detail}</span>{/if}
      </span>
    </button>
  </li>
{/snippet}

{#snippet ideaItem(idea: BrainDump)}
  <li>
    <button class="item" onclick={() => (selected = { kind: 'idea', idea })}>
      <span class="item-text">
        <span class="item-title idea">{idea.text}</span>
        <span class="item-detail">{relativeDay(idea.createdAt)}</span>
      </span>
    </button>
  </li>
{/snippet}

<div class="screen">
  <header class="top">
    <button class="back" aria-label={t.common.back} onclick={back}>←</button>
    <h1>{t.drawer.title}</h1>
  </header>

  <div class="tabs" role="tablist">
    <button
      role="tab"
      id="tab-quests"
      aria-selected={tab === 'quests'}
      aria-controls="panel"
      class={['tab', { current: tab === 'quests' }]}
      onclick={() => (tab = 'quests')}>{t.drawer.tabQuests}</button
    >
    <button
      role="tab"
      id="tab-ideas"
      aria-selected={tab === 'ideas'}
      aria-controls="panel"
      class={['tab', { current: tab === 'ideas' }]}
      onclick={() => (tab = 'ideas')}>{t.drawer.tabIdeas}</button
    >
  </div>

  <div class="panel" id="panel" role="tabpanel" aria-labelledby={tab === 'quests' ? 'tab-quests' : 'tab-ideas'}>
    {#if tab === 'quests'}
      {#if waiting.length === 0}
        <p class="empty">{t.drawer.emptyQuests}</p>
      {:else}
        <ul>
          {#each waiting as quest (quest.id)}
            {@const status = quest.status === 'reserve' ? t.drawer.statusReserve : t.drawer.statusAside}
            {@render questItem(
              quest,
              quest.durationMin !== null ? `${status} · ${t.energy.duration(quest.durationMin)}` : status,
            )}
          {/each}
        </ul>
      {/if}

      {#if done.length > 0}
        <details>
          <summary>{t.drawer.accomplished}</summary>
          <ul>
            {#each done as quest (quest.id)}
              {@render questItem(quest, t.drawer.doneWhen(relativeDay(quest.completedAt ?? quest.createdAt)))}
            {/each}
          </ul>
        </details>
      {/if}

      {#if archivedQuests.length > 0}
        <details>
          <summary>{t.drawer.archives}</summary>
          <ul>
            {#each archivedQuests as quest (quest.id)}
              {@render questItem(quest, null)}
            {/each}
          </ul>
        </details>
      {/if}
    {:else}
      {#if ideas.length === 0}
        <p class="empty">{t.drawer.emptyIdeas}</p>
      {:else}
        <ul>
          {#each ideas as idea (idea.id)}
            {@render ideaItem(idea)}
          {/each}
        </ul>
      {/if}

      {#if archivedIdeas.length > 0}
        <details>
          <summary>{t.drawer.archives}</summary>
          <ul>
            {#each archivedIdeas as idea (idea.id)}
              {@render ideaItem(idea)}
            {/each}
          </ul>
        </details>
      {/if}
    {/if}
  </div>
</div>

<ActionSheet title={sheetTitle} actions={sheetActions} onClose={close} />

<!-- « Garder » est le bouton principal : supprimer demande un geste volontaire. -->
<ConfirmDialog
  open={toDelete !== null}
  message={t.drawer.deleteConfirm}
  confirmLabel={t.drawer.deleteKeep}
  cancelLabel={t.drawer.deleteConfirmButton}
  onConfirm={() => (toDelete = null)}
  onCancel={confirmDelete}
/>

<IdeaTextDialog initial={editingIdea?.text ?? null} onSave={saveIdeaText} onCancel={() => (editingIdea = null)} />

<style>
  .screen {
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: calc(var(--screen-padding) + env(safe-area-inset-top)) var(--screen-padding)
      calc(var(--screen-padding) + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .back {
    width: var(--touch-min);
    height: var(--touch-min);
    flex-shrink: 0;
    background: none;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    color: var(--color-text-main);
    font-size: var(--font-size-quest-title);
    cursor: pointer;
  }

  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
  }

  .tabs {
    display: flex;
    gap: var(--space-1);
    padding: var(--space-1);
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-pill);
  }

  .tab {
    flex: 1;
    min-height: var(--touch-min);
    background: none;
    border: none;
    border-radius: var(--radius-pill);
    color: var(--color-text-sub);
    font-size: var(--font-size-body);
    cursor: pointer;
  }

  .tab.current {
    background: var(--color-accent-main);
    color: var(--color-text-on-accent);
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .item {
    width: 100%;
    min-height: var(--touch-min);
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    text-align: left;
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
    color: var(--color-text-main);
    cursor: pointer;
  }

  .item:active {
    filter: brightness(1.12);
  }

  .item-text {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .item-title {
    font-size: var(--font-size-body);
    overflow-wrap: anywhere;
  }

  /* Une idée longue est coupée à trois lignes dans la liste (le texte entier reste dans la feuille). */
  .item-title.idea {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .item-detail {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  details {
    display: flex;
    flex-direction: column;
  }

  summary {
    min-height: var(--touch-min);
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-sub);
    font-size: var(--font-size-body);
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::before {
    content: '▸';
    transition: transform var(--duration-fast) var(--easing-soft);
  }

  details[open] summary::before {
    transform: rotate(90deg);
  }

  .empty {
    color: var(--color-text-sub);
    text-align: center;
    padding: var(--space-4) 0;
  }
</style>
