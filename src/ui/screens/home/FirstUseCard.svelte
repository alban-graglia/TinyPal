<script lang="ts">
  // 01 · Première ouverture : accueillir sans submerger, une seule action possible.
  import type { CompanionId } from '../../../core/models';
  import { t } from '../../../i18n';
  import CardCompanion from '../../companion/CardCompanion.svelte';
  import Button from '../../components/Button.svelte';
  import Card from '../../components/Card.svelte';

  interface Props {
    companion: CompanionId;
    onCreate: () => void;
  }

  let { companion, onCreate }: Props = $props();
  let bubble = $state<string | null>(t.firstUse.bubble);
</script>

<Card>
  <div class="body">
    <CardCompanion {companion} mood="neutral" {bubble} onBubbleDismiss={() => (bubble = null)} />
    <h1>{t.firstUse.title}</h1>
    <p>{t.firstUse.subtitle}</p>
  </div>
  <Button full onclick={onCreate}>{t.firstUse.create}</Button>
</Card>

<style>
  .body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    text-align: center;
    padding-bottom: var(--space-3);
  }

  h1 {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
    margin-top: var(--space-3);
  }

  p {
    color: var(--color-text-sub);
    font-size: var(--font-size-caption);
  }
</style>
