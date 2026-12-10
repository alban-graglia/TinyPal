<script lang="ts">
  // 07 · Éditeur de quête : créer une quête sans corvée. Un titre suffit.
  import { onMount } from 'svelte';
  import { go, goBack, nav, setLeaveGuard } from '../../../app/navigation.svelte';
  import { store } from '../../../app/store.svelte';
  import { showToast } from '../../../app/toast.svelte';
  import type { DurationMin, Energy } from '../../../core/models';
  import { MAX_STEPS, QUEST_TITLE_MAX, STEP_TEXT_MAX } from '../../../core/rules';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import ConfirmDialog from '../../components/ConfirmDialog.svelte';
  import DurationPicker from '../../components/DurationPicker.svelte';
  import EnergyPicker from '../../components/EnergyPicker.svelte';
  import ScreenLayout from '../ScreenLayout.svelte';

  // Idée du vide-cerveau à transformer (titre prérempli), si on vient de là.
  const ideaId = nav.editor.ideaId ?? null;
  // Quête existante à modifier (depuis le tiroir) : mêmes champs, préremplis.
  const editedQuest = nav.editor.questId ? store.quests.find((q) => q.id === nav.editor.questId) : undefined;
  const editing = nav.editor.questId !== undefined;

  /** Une ligne de micro-étape. `id` : étape déjà enregistrée (elle garde son état « faite »). */
  interface StepRow {
    key: number;
    id?: string;
    text: string;
    done: boolean;
  }

  let nextKey = 0;
  let title = $state(editedQuest?.title ?? '');
  let energy = $state<Energy>(editedQuest?.energy ?? 'normal');
  let durationMin = $state<DurationMin | null>(editedQuest?.durationMin ?? null);
  let steps = $state<StepRow[]>(
    (editedQuest?.steps ?? []).map((s) => ({ key: nextKey++, id: s.id, text: s.text, done: s.doneAt !== null })),
  );

  /** Résumé du formulaire, pour savoir si quelque chose a changé en mode modification. */
  const snapshot = () =>
    JSON.stringify({ title, energy, durationMin, steps: steps.map((s) => [s.id ?? null, s.text]) });
  const original = snapshot();
  // Le conseil des micro-étapes n'est affiché qu'une seule fois pour toujours.
  const showTip = !store.settings.stepsTipSeen;
  let busy = $state(false);
  /** La quête a été enregistrée : on peut partir sans rien demander. */
  let saved = false;
  let headerBubble = $state<string | null>(t.questEditor.bubble);

  let titleInput = $state<HTMLInputElement>();
  let leaveDialogOpen = $state(false);
  let pendingLeave: (() => void) | null = null;

  const hasTitle = $derived(title.trim().length > 0);
  const dirty = $derived(
    editing ? snapshot() !== original : hasTitle || steps.some((s) => s.text.trim().length > 0),
  );

  onMount(() => {
    // Quête introuvable (supprimée entre-temps) : on revient simplement en arrière.
    if (editing && !editedQuest) {
      goBack();
      return;
    }
    if (!editing) titleInput?.focus();
    if (showTip) void store.updateSettings({ stepsTipSeen: true });
    if (ideaId) {
      store.repos.brainDumps.get(ideaId).then((idea) => {
        if (idea && title === '') title = [...idea.text].slice(0, QUEST_TITLE_MAX).join('');
      });
    }
    // Ne jamais perdre ce qui a été tapé sans demander.
    return setLeaveGuard((proceed) => {
      if (saved || !dirty) return true;
      pendingLeave = proceed;
      leaveDialogOpen = true;
      return false;
    });
  });

  async function addStep() {
    if (steps.length >= MAX_STEPS) return;
    const key = nextKey++;
    steps.push({ key, text: '', done: false });
    // Le nouveau champ reçoit le curseur.
    await Promise.resolve();
    document.querySelector<HTMLInputElement>(`[data-step-key="${key}"]`)?.focus();
  }

  function removeStep(key: number) {
    steps = steps.filter((s) => s.key !== key);
  }

  async function save(startNow: boolean): Promise<boolean> {
    if (!hasTitle || busy) return false;
    busy = true;
    try {
      if (editedQuest) {
        // Mode modification : les étapes déjà faites gardent leur état, et l'XP ne bouge jamais.
        const result = await store.updateQuest(editedQuest.id, {
          title,
          energy,
          durationMin,
          steps: steps.map((s) => ({ id: s.id, text: s.text })),
        });
        if (!result.ok) return false;
        saved = true;
        return true;
      }
      const result = await store.createQuest(
        {
          title,
          energy,
          durationMin,
          steps: steps.map((s) => s.text),
          sourceBrainDumpId: ideaId,
        },
        startNow,
      );
      if (!result.ok) return false;
      saved = true;
      if (startNow && result.value.previousActiveId) showToast(t.pickQuest.otherQuestInReserve);
      if (!startNow) showToast(t.questEditor.storedInReserve);
      return true;
    } finally {
      busy = false;
    }
  }

  async function startNow() {
    if (await save(true)) go('home');
  }

  async function saveChanges() {
    if (await save(false)) goBack();
  }

  function submit() {
    void (editing ? saveChanges() : startNow());
  }

  async function putInReserve() {
    if (await save(false)) goBack();
  }

  // « Garder cette quête en brouillon ? » : oui = ranger en réserve (décision validée).
  async function keepDraft() {
    leaveDialogOpen = false;
    if (!hasTitle) {
      // Sans titre, on ne peut pas ranger la quête : on reste pour le compléter.
      pendingLeave = null;
      titleInput?.focus();
      return;
    }
    if (await save(false)) pendingLeave?.();
    pendingLeave = null;
  }

  function dropDraft() {
    leaveDialogOpen = false;
    saved = true;
    pendingLeave?.();
    pendingLeave = null;
  }
</script>

<ScreenLayout mood="neutral" current={null} {headerBubble} onHeaderBubbleDismiss={() => (headerBubble = null)}>
  <Card>
    <form
      onsubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {#if editing}
        <h1>{t.questEditor.editTitle}</h1>
      {:else if ideaId}
        <h1>{t.questEditor.fromIdeaTitle}</h1>
      {/if}

      <label class="field">
        <span class="label">{t.questEditor.titleLabel}</span>
        <input
          bind:this={titleInput}
          bind:value={title}
          type="text"
          maxlength={QUEST_TITLE_MAX}
          placeholder={t.questEditor.titlePlaceholder}
          enterkeyhint="go"
          autocomplete="off"
        />
      </label>

      <div class="options">
        <div class="field">
          <span class="label">{t.questEditor.energyLabel}</span>
          <EnergyPicker bind:value={energy} label={t.questEditor.energyLabel} />
        </div>

        <div class="field">
          <span class="label">{t.questEditor.durationLabel}</span>
          <DurationPicker bind:value={durationMin} label={t.questEditor.durationLabel} />
        </div>

        <div class="field">
          <span class="label">{t.questEditor.stepsLabel}</span>
          {#if showTip}
            <p class="tip">{t.questEditor.stepsTip}</p>
          {/if}
          {#each steps as step, i (step.key)}
            <div class="step-row">
              {#if step.done}
                <span class="done-mark" role="img" aria-label={t.questEditor.stepDone} title={t.questEditor.stepDone}
                  >✓</span
                >
              {/if}
              <input
                data-step-key={step.key}
                bind:value={step.text}
                type="text"
                maxlength={STEP_TEXT_MAX}
                placeholder={t.questEditor.stepPlaceholder(i + 1)}
                aria-label={t.questEditor.stepPlaceholder(i + 1)}
                autocomplete="off"
              />
              <button
                type="button"
                class="remove"
                aria-label={t.questEditor.removeStep}
                onclick={() => removeStep(step.key)}>×</button
              >
            </div>
          {/each}
          {#if steps.length < MAX_STEPS}
            <Button variant="secondary" full onclick={addStep}>{t.questEditor.addStep}</Button>
          {/if}
        </div>
      </div>

      <div class="actions">
        {#if editing}
          <Button type="submit" full disabled={!hasTitle || busy}>{t.common.save}</Button>
        {:else}
          <Button type="submit" full disabled={!hasTitle || busy}>{t.questEditor.startNow}</Button>
          <Button variant="secondary" full disabled={!hasTitle || busy} onclick={putInReserve}>
            {t.questEditor.putInReserve}
          </Button>
        {/if}
      </div>
    </form>
  </Card>
</ScreenLayout>

<ConfirmDialog
  open={leaveDialogOpen}
  message={editing ? t.questEditor.keepChanges : t.questEditor.keepDraft}
  confirmLabel={editing ? t.questEditor.keepChangesYes : t.questEditor.keepDraftYes}
  cancelLabel={editing ? t.questEditor.keepChangesNo : t.questEditor.keepDraftNo}
  onConfirm={keepDraft}
  onCancel={dropDraft}
/>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  h1 {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .label {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  input {
    min-height: var(--touch-min);
    width: 100%;
    padding: 0 var(--space-3);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    font-size: var(--font-size-body);
  }

  input::placeholder {
    color: var(--color-text-sub);
  }

  input:focus-visible {
    outline: 2px solid var(--color-accent-main);
    outline-offset: 0;
  }

  .options {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .tip {
    font-size: var(--font-size-caption);
    color: var(--color-accent-reward);
  }

  .step-row {
    display: flex;
    gap: var(--space-2);
  }

  .done-mark {
    flex-shrink: 0;
    width: var(--touch-min);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent-reward);
    font-size: var(--font-size-quest-title);
  }

  .remove {
    flex-shrink: 0;
    width: var(--touch-min);
    min-height: var(--touch-min);
    background: none;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    color: var(--color-text-sub);
    font-size: var(--font-size-quest-title);
    cursor: pointer;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
</style>
