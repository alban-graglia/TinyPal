<script lang="ts">
  // Écran provisoire pour ce qui n'est pas encore construit (étapes 13 à 17).
  // En développement seulement, il propose d'ajouter des quêtes d'exemple pour essayer l'accueil.
  import { go, type ScreenId } from '../../../app/navigation.svelte';
  import { store } from '../../../app/store.svelte';
  import { t } from '../../../i18n';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';
  import ScreenLayout from '../ScreenLayout.svelte';

  interface Props {
    screen: Exclude<ScreenId, 'home' | 'pick' | 'editor'>;
  }

  let { screen }: Props = $props();

  const isDev = import.meta.env.DEV;
  let seeded = $state(false);

  async function seed(startFirst: boolean) {
    const samples = startFirst ? t.dev.samples.slice(0, 1) : t.dev.samples;
    for (const sample of samples) {
      await store.createQuest({ ...sample, steps: [...sample.steps] }, startFirst);
    }
    seeded = true;
    if (startFirst) go('home');
  }
</script>

<ScreenLayout mood="neutral" current={screen === 'brainDump' ? 'brainDump' : null}>
  <Card>
    <h1>{t.comingSoon.title[screen]}</h1>
    <p>{t.comingSoon.text}</p>
    {#if isDev}
      <Button variant="secondary" full onclick={() => seed(false)}>{t.dev.seed}</Button>
      <Button variant="secondary" full onclick={() => seed(true)}>{t.dev.seedStart}</Button>
      {#if seeded}<p>{t.dev.seedDone}</p>{/if}
    {/if}
  </Card>
</ScreenLayout>

<style>
  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
  }

  p {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }
</style>
