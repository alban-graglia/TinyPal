<script lang="ts">
  // 05 · Vide-cerveau : noter une idée en moins de 2 secondes, sans rien décider d'autre.
  import { onDestroy, onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { goBack } from '../../../app/navigation.svelte';
  // Le texte tapé est gardé hors de l'écran (app/drafts) : il survit à un aller-retour dans les réglages.
  import { drafts } from '../../../app/drafts.svelte';
  import { focusOrigin } from '../../../app/feedback';
  import { feedback } from '../../../app/rewards';
  import { store } from '../../../app/store.svelte';
  import { BRAINDUMP_TEXT_MAX } from '../../../core/rules';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import ScreenLayout from '../ScreenLayout.svelte';

  /** Durée de l'état « C'est noté ! » avant de revenir au champ vide. */
  const CAPTURED_MS = 1200;

  let busy = $state(false);
  /** État « capturé » : null, ou l'XP gagnée par la dernière capture (0 au-delà du plafond du jour). */
  let captured = $state<{ xpGained: number } | null>(null);
  let headerBubble = $state<string | null>(t.brainDump.bubble);
  let field = $state<HTMLTextAreaElement>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const canSave = $derived(drafts.brainDump.trim().length > 0 && !busy);

  // Clavier ouvert automatiquement, curseur dans le champ.
  onMount(() => focusAtEnd());

  /** Curseur à la fin du texte (on reprend là où on s'était arrêté). */
  function focusAtEnd() {
    if (!field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }
  onDestroy(() => clearTimeout(timer));

  async function save() {
    if (!canSave) return;
    const origin = focusOrigin();
    busy = true;
    try {
      const result = await store.captureIdea(drafts.brainDump);
      if (!result.ok) return;
      feedback.celebrate(['capture'], origin);
      drafts.brainDump = '';
      captured = { xpGained: result.value.xpGained };
      clearTimeout(timer);
      timer = setTimeout(() => {
        captured = null;
        // Prêt pour une autre idée.
        requestAnimationFrame(() => field?.focus());
      }, CAPTURED_MS);
    } finally {
      busy = false;
    }
  }

  function onKeydown(event: KeyboardEvent) {
    // Ctrl/Cmd + Entrée note l'idée (Entrée seule fait un retour à la ligne).
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void save();
    }
  }
</script>

<ScreenLayout
  mood={captured ? 'happy' : 'neutral'}
  current="brainDump"
  {headerBubble}
  onHeaderBubbleDismiss={() => (headerBubble = null)}
>
  <Card>
    <div class="zone">
      {#if captured}
        <div class="captured" in:fade={{ duration: 150 }}>
          <svg class="check" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" />
            <path d="M15 24.5 L21.5 31 L33.5 18" />
          </svg>
          <p class="saved" role="status">{t.brainDump.saved}</p>
          {#if captured.xpGained > 0}
            <p class="xp">{t.common.xp(captured.xpGained)}</p>
          {/if}
        </div>
      {:else}
        <textarea
          bind:this={field}
          bind:value={drafts.brainDump}
          rows="4"
          maxlength={BRAINDUMP_TEXT_MAX}
          placeholder={t.brainDump.placeholder}
          aria-label={t.brainDump.placeholder}
          onkeydown={onKeydown}
        ></textarea>
      {/if}
    </div>
    <Button full disabled={!canSave || captured !== null} onclick={save}>{t.brainDump.save}</Button>
    <Button variant="secondary" full onclick={goBack}>{t.brainDump.done}</Button>
  </Card>
</ScreenLayout>

<style>
  .zone {
    display: grid;
    min-height: 8.5rem;
  }

  textarea {
    width: 100%;
    min-height: 8.5rem;
    padding: var(--space-3);
    resize: none;
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-button);
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }

  textarea::placeholder {
    color: var(--color-text-sub);
  }

  textarea:focus-visible {
    outline: 2px solid var(--color-accent-main);
    outline-offset: 0;
  }

  .captured {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
  }

  /* Coche douce. */
  .check {
    width: 48px;
    height: 48px;
    fill: none;
    stroke: var(--color-accent-main);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .saved {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }

  .xp {
    font-size: var(--font-size-caption);
    color: var(--color-accent-reward);
  }
</style>
