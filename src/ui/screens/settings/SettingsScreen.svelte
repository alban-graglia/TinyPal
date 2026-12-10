<script lang="ts">
  // 09a · Réglages : compagnon, sons, vibrations, animations, sauvegarde, à propos, remise à zéro.
  import { go, goBack, nav } from '../../../app/navigation.svelte';
  import { feedback } from '../../../app/rewards';
  import { store } from '../../../app/store.svelte';
  import { showToast } from '../../../app/toast.svelte';
  import { APP_VERSION } from '../../../app/version';
  import type { CompanionId, ReducedMotion } from '../../../core/models';
  import { t } from '../../../i18n';
  import { downloadTextFile, readTextFile } from '../../../services/files';
  import Companion from '../../companion/Companion.svelte';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import ChoicePicker from '../../components/ChoicePicker.svelte';
  import ConfirmDialog from '../../components/ConfirmDialog.svelte';
  import Switch from '../../components/Switch.svelte';
  import SubScreen from '../SubScreen.svelte';
  import CompanionPicker from './CompanionPicker.svelte';

  let mode = $state<'main' | 'companion'>('main');

  // Volume affiché en pourcentage ; enregistré quand on lâche le curseur.
  let volume = $state(Math.round(store.settings.volume * 100));

  const motionOptions: { value: ReducedMotion; label: string }[] = [
    { value: 'auto', label: t.settings.reducedMotionAuto },
    { value: 'on', label: t.settings.reducedMotionOn },
    { value: 'off', label: t.settings.reducedMotionOff },
  ];

  let fileInput = $state<HTMLInputElement>();
  /** Fichier de sauvegarde valable, en attente de confirmation. */
  let pendingImport = $state<string | null>(null);
  /** Remise à zéro : 0 rien, 1 première question, 2 seconde question. */
  let resetStep = $state<0 | 1 | 2>(0);

  function back() {
    if (mode === 'companion') {
      mode = 'main';
      return;
    }
    // Après un passage par l'éditeur, le retour ramène à l'accueil plutôt qu'à un éditeur vide.
    if (nav.previous === 'editor') go('home');
    else goBack();
  }

  async function chooseCompanion(companion: CompanionId) {
    await store.updateSettings({ companion });
    mode = 'main';
  }

  async function exportBackup() {
    const { fileName, json } = await store.exportBackup();
    downloadTextFile(fileName, json);
  }

  async function onFileChosen(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await readTextFile(file);
    // On vérifie le fichier avant de demander quoi que ce soit.
    if (!store.checkBackup(text).ok) {
      showToast(t.settings.importInvalid, { duration: 5000 });
      return;
    }
    pendingImport = text;
  }

  async function confirmImport() {
    const text = pendingImport;
    pendingImport = null;
    if (text === null) return;
    const result = await store.importBackup(text);
    showToast(result.ok ? t.settings.importDone : t.settings.importInvalid);
    volume = Math.round(store.settings.volume * 100);
  }

  async function confirmReset() {
    resetStep = 0;
    await store.resetAll();
    go('home');
  }
</script>

<SubScreen title={mode === 'main' ? t.settings.title : t.settings.changeCompanion} onBack={back}>
  {#if mode === 'companion'}
    <CompanionPicker current={store.companion} onValidate={chooseCompanion} />
  {:else}
    <Card>
      <div class="companion">
        <Companion companion={store.companion} size="large" decorative />
        <p class="name">{t.companions.name[store.companion]}</p>
      </div>
      <Button variant="secondary" full onclick={() => (mode = 'companion')}>{t.settings.changeCompanion}</Button>
    </Card>

    <Card>
      <Switch
        label={t.settings.sounds}
        checked={store.settings.soundOn}
        onchange={(soundOn) => store.updateSettings({ soundOn })}
      />
      <label class={['volume', { off: !store.settings.soundOn }]}>
        <span>{t.settings.volume}</span>
        <input
          type="range"
          min="0"
          max="100"
          step="10"
          bind:value={volume}
          disabled={!store.settings.soundOn}
          aria-valuetext={t.settings.volumePercent(volume)}
          onchange={async () => {
            await store.updateSettings({ volume: volume / 100 });
            feedback.previewSound();
          }}
        />
        <span class="value">{t.settings.volumePercent(volume)}</span>
      </label>
      <Switch
        label={t.settings.vibrations}
        checked={store.settings.hapticsOn}
        onchange={(hapticsOn) => store.updateSettings({ hapticsOn })}
      />
      <div class="field">
        <span>{t.settings.reducedMotion}</span>
        <ChoicePicker
          label={t.settings.reducedMotion}
          options={motionOptions}
          value={store.settings.reducedMotion}
          onchange={(reducedMotion) => store.updateSettings({ reducedMotion })}
        />
      </div>
    </Card>

    <Card>
      <h2>{t.settings.myData}</h2>
      <Button variant="secondary" full onclick={exportBackup}>{t.settings.export}</Button>
      <Button variant="secondary" full onclick={() => fileInput?.click()}>{t.settings.import}</Button>
      <input
        bind:this={fileInput}
        class="hidden"
        type="file"
        accept=".json,application/json"
        tabindex="-1"
        aria-hidden="true"
        onchange={onFileChosen}
      />
    </Card>

    <Card>
      <h2>{t.settings.about}</h2>
      <p class="sub">{t.settings.version(APP_VERSION)}</p>
      <p class="sub">{t.settings.underConstruction}</p>
    </Card>

    <button class="reset" onclick={() => (resetStep = 1)}>{t.settings.resetAll}</button>
  {/if}
</SubScreen>

<!-- Pour les choix qui effacent des données, le bouton principal est toujours celui qui garde tout. -->
<ConfirmDialog
  open={pendingImport !== null}
  message={t.settings.importConfirm}
  confirmLabel={t.settings.importCancel}
  cancelLabel={t.settings.importConfirmButton}
  onConfirm={() => (pendingImport = null)}
  onCancel={confirmImport}
/>

<ConfirmDialog
  open={resetStep === 1}
  message={t.settings.resetConfirm1}
  confirmLabel={t.settings.resetCancel}
  cancelLabel={t.settings.resetConfirmButton}
  onConfirm={() => (resetStep = 0)}
  onCancel={() => (resetStep = 2)}
/>

<ConfirmDialog
  open={resetStep === 2}
  message={t.settings.resetConfirm2}
  confirmLabel={t.settings.resetCancel}
  cancelLabel={t.settings.resetConfirmButton}
  onConfirm={() => (resetStep = 0)}
  onCancel={confirmReset}
/>

<style>
  .companion {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
  }

  .name {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }

  h2 {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }

  .volume {
    min-height: var(--touch-min);
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .volume.off {
    color: var(--color-text-sub);
  }

  .volume input {
    flex: 1;
    min-height: var(--touch-min);
    accent-color: var(--color-accent-main);
  }

  .value {
    min-width: 3.5em;
    text-align: right;
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .sub {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }

  .hidden {
    display: none;
  }

  /* Discret, tout en bas, sans rouge. */
  .reset {
    align-self: center;
    min-height: var(--touch-min);
    padding: 0 var(--space-3);
    background: none;
    border: none;
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
