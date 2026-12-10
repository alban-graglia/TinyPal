<script lang="ts">
  // Point d'entrée de l'interface : charge les données, puis affiche l'écran courant.
  import ComingSoonScreen from '../ui/screens/placeholder/ComingSoonScreen.svelte';
  import HomeScreen from '../ui/screens/home/HomeScreen.svelte';
  import { nav } from './navigation.svelte';
  import { store } from './store.svelte';

  store.refresh();
</script>

{#if store.ready}
  {#if nav.screen === 'home'}
    <HomeScreen />
  {:else}
    <ComingSoonScreen screen={nav.screen} />
  {/if}
{/if}
