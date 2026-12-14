<script lang="ts">
  // 07 · Éditeur de quête : créer une quête sans corvée. Un titre suffit.
  import { onDestroy, onMount, tick } from 'svelte';
  import { go, goBack, nav, setLeaveGuard } from '../../../app/navigation.svelte';
  import { store } from '../../../app/store.svelte';
  import { showToast } from '../../../app/toast.svelte';
  import type { DurationMin, Energy } from '../../../core/models';
  import {
    MAX_STEPS,
    QUEST_TITLE_MAX,
    STEP_TEXT_MAX,
    doneStepsFirst,
    firstMovableIndex,
    moveStep,
    questTitleFromIdea,
  } from '../../../core/rules';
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
  // Les étapes déjà faites sont toujours en haut (elles ne bougent pas, voir core/rules/stepOrder).
  let steps = $state<StepRow[]>(
    doneStepsFirst(
      (editedQuest?.steps ?? []).map((s) => ({ key: nextKey++, id: s.id, text: s.text, done: s.doneAt !== null })),
    ),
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
        if (idea && title === '') title = questTitleFromIdea(idea.text);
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

  // --- Réordonner les étapes : glisser la poignée ⠿ (au doigt ou à la souris), ou flèches haut/bas ---

  /** Au moins deux étapes à faire : on peut changer l'ordre (les étapes faites restent fixes en haut). */
  const canReorder = $derived(steps.length - firstMovableIndex(steps) >= 2);
  const hasDoneSteps = $derived(steps.some((s) => s.done));

  /** Glissement en cours. Positions mesurées au départ, en coordonnées de la page (indépendantes du défilement). */
  interface Drag {
    pointerId: number;
    from: number;
    to: number;
    /** Déplacement vertical de l'étape tenue, en px (limité à la zone permise). */
    dy: number;
    startPageY: number;
    tops: number[];
    heights: number[];
    /** Place occupée par une étape (hauteur + espace), pour décaler les autres. */
    slot: number;
    minDy: number;
    maxDy: number;
  }

  let stepList = $state<HTMLElement>();
  let drag = $state<Drag | null>(null);
  let lastClientY = 0;
  let scrollFrame = 0;
  /** Près du haut ou du bas de l'écran, la page défile toute seule pendant le glissement (en px). */
  const AUTO_SCROLL_EDGE = 64;
  const AUTO_SCROLL_STEP = 8;

  function startDrag(event: PointerEvent, index: number) {
    if (drag || event.button !== 0 || !canReorder) return;
    const rows = [...(stepList?.querySelectorAll<HTMLElement>('.step-row') ?? [])];
    if (rows.length !== steps.length) return;
    event.preventDefault();
    const rects = rows.map((row) => row.getBoundingClientRect());
    const tops = rects.map((r) => r.top + window.scrollY);
    const heights = rects.map((r) => r.height);
    const gap = rects.length > 1 ? rects[1]!.top - rects[0]!.bottom : 0;
    const first = firstMovableIndex(steps);
    const last = steps.length - 1;
    drag = {
      pointerId: event.pointerId,
      from: index,
      to: index,
      dy: 0,
      startPageY: event.clientY + window.scrollY,
      tops,
      heights,
      slot: heights[index]! + gap,
      minDy: tops[first]! - tops[index]!,
      maxDy: tops[last]! + heights[last]! - (tops[index]! + heights[index]!),
    };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    lastClientY = event.clientY;
    scrollFrame = requestAnimationFrame(autoScroll);
  }

  /** Suit le doigt : place l'étape tenue et calcule sa nouvelle place. */
  function followPointer(clientY: number) {
    const d = drag;
    if (!d) return;
    const dy = clientY + window.scrollY - d.startPageY;
    d.dy = Math.min(Math.max(dy, d.minDy), d.maxDy);
    const center = d.tops[d.from]! + d.heights[d.from]! / 2 + d.dy;
    let to = 0;
    d.tops.forEach((top, j) => {
      if (j !== d.from && top + d.heights[j]! / 2 < center) to++;
    });
    d.to = Math.max(to, firstMovableIndex(steps));
  }

  function onDragMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    lastClientY = event.clientY;
    followPointer(event.clientY);
  }

  function autoScroll() {
    if (!drag) return;
    const by =
      lastClientY < AUTO_SCROLL_EDGE
        ? -AUTO_SCROLL_STEP
        : lastClientY > window.innerHeight - AUTO_SCROLL_EDGE
          ? AUTO_SCROLL_STEP
          : 0;
    if (by !== 0) {
      window.scrollBy(0, by);
      followPointer(lastClientY);
    }
    scrollFrame = requestAnimationFrame(autoScroll);
  }

  /** Fin du glissement : on range l'étape à sa nouvelle place (ou on la laisse, si le navigateur a annulé). */
  function endDrag(keep: boolean) {
    const d = drag;
    if (!d) return;
    cancelAnimationFrame(scrollFrame);
    drag = null;
    if (keep && d.to !== d.from) steps = moveStep(steps, d.from, d.to);
  }

  /** Décalage d'une étape pendant le glissement : l'étape tenue suit le doigt, les autres lui font de la place. */
  function rowOffset(index: number): number {
    const d = drag;
    if (!d) return 0;
    if (index === d.from) return d.dy;
    if (d.from < d.to && index > d.from && index <= d.to) return -d.slot;
    if (d.to < d.from && index >= d.to && index < d.from) return d.slot;
    return 0;
  }

  /** Clavier : flèches haut et bas sur la poignée. */
  async function onHandleKey(event: KeyboardEvent, index: number) {
    const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (by === 0) return;
    event.preventDefault();
    const key = steps[index]?.key;
    const next = moveStep(steps, index, index + by);
    if (next.every((s, i) => s === steps[i])) return;
    steps = next;
    // La poignée garde le focus pour enchaîner les déplacements.
    await tick();
    document.querySelector<HTMLButtonElement>(`[data-handle-key="${key}"]`)?.focus();
  }

  onDestroy(() => cancelAnimationFrame(scrollFrame));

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
          autocapitalize="sentences"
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
          <div class={['steps', { dragging: drag !== null }]} bind:this={stepList}>
            {#each steps as step, i (step.key)}
              {@const offset = rowOffset(i)}
              <div
                class={['step-row', { lifted: drag?.from === i }]}
                style:transform={offset !== 0 ? `translateY(${offset}px)` : null}
              >
                {#if step.done}
                  <span class="done-mark" role="img" aria-label={t.questEditor.stepDone} title={t.questEditor.stepDone}
                    >✓</span
                  >
                {:else if canReorder}
                  <button
                    type="button"
                    class="handle"
                    data-handle-key={step.key}
                    aria-label={t.questEditor.moveStep}
                    title={t.questEditor.moveStep}
                    onpointerdown={(e) => startDrag(e, i)}
                    onpointermove={onDragMove}
                    onpointerup={() => endDrag(true)}
                    onpointercancel={() => endDrag(false)}
                    onlostpointercapture={() => endDrag(true)}
                    onkeydown={(e) => onHandleKey(e, i)}>⠿</button
                  >
                {:else if hasDoneSteps}
                  <!-- Garde l'alignement avec les étapes faites (✓). -->
                  <span class="handle-space"></span>
                {/if}
                <input
                  data-step-key={step.key}
                  bind:value={step.text}
                  type="text"
                  maxlength={STEP_TEXT_MAX}
                  placeholder={t.questEditor.stepPlaceholder(i + 1)}
                  aria-label={t.questEditor.stepPlaceholder(i + 1)}
                  autocapitalize="sentences"
                />
                <button
                  type="button"
                  class="remove"
                  aria-label={t.questEditor.removeStep}
                  onclick={() => removeStep(step.key)}>×</button
                >
              </div>
            {/each}
          </div>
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

  .steps {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .step-row {
    display: flex;
    gap: var(--space-2);
  }

  /* Pendant un glissement, les autres étapes se poussent en douceur (sans mouvement si animations réduites). */
  .steps.dragging .step-row:not(.lifted) {
    transition: transform calc(var(--duration-fast) * var(--motion-scale)) ease-out;
  }

  /* L'étape tenue passe au-dessus des autres et se distingue par sa bordure. */
  .step-row.lifted {
    position: relative;
    z-index: 1;
  }

  .step-row.lifted input {
    border-color: var(--color-accent-main);
  }

  /* Poignée : seule zone qui lance le glissement ; le reste de la page défile normalement. */
  .handle {
    flex-shrink: 0;
    width: var(--touch-min);
    min-height: var(--touch-min);
    background: none;
    border: none;
    border-radius: var(--radius-button);
    color: var(--color-text-sub);
    font-size: var(--font-size-quest-title);
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  .steps.dragging .handle {
    cursor: grabbing;
  }

  .step-row.lifted .handle {
    color: var(--color-accent-main);
  }

  .handle-space {
    flex-shrink: 0;
    width: var(--touch-min);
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
