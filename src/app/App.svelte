<script lang="ts">
  // Point d'entrée de l'interface : charge les données, puis affiche l'écran courant.
  import Toast from '../ui/components/Toast.svelte';
  import HomeScreen from '../ui/screens/home/HomeScreen.svelte';
  import BrainDumpScreen from '../ui/screens/brainDump/BrainDumpScreen.svelte';
  import EditorScreen from '../ui/screens/editor/EditorScreen.svelte';
  import PickScreen from '../ui/screens/pick/PickScreen.svelte';
  import DrawerScreen from '../ui/screens/drawer/DrawerScreen.svelte';
  import ComingSoonScreen from '../ui/screens/placeholder/ComingSoonScreen.svelte';
  import { nav } from './navigation.svelte';
  import { store } from './store.svelte';
  import { hideToast, toastState } from './toast.svelte';

  store.refresh();
</script>

{#if store.ready}
  {#if nav.screen === 'home'}
    <HomeScreen />
  {:else if nav.screen === 'brainDump'}
    <BrainDumpScreen />
  {:else if nav.screen === 'editor'}
    <EditorScreen />
  {:else if nav.screen === 'pick'}
    <PickScreen />
  {:else if nav.screen === 'drawer'}
    <DrawerScreen />
  {:else}
    <ComingSoonScreen screen={nav.screen} />
  {/if}
{/if}

<Toast
  text={toastState.current?.text ?? null}
  actionLabel={toastState.current?.action?.label}
  onAction={toastState.current?.action
    ? () => {
        const action = toastState.current?.action;
        hideToast();
        action?.run();
      }
    : undefined}
/>
