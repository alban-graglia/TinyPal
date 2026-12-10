<script lang="ts">
  // Interrupteur marche / arrêt, toute la ligne est touchable (48 px de haut au minimum).
  interface Props {
    label: string;
    checked: boolean;
    onchange: (checked: boolean) => void;
  }

  let { label, checked, onchange }: Props = $props();
</script>

<button type="button" role="switch" aria-checked={checked} class="row" onclick={() => onchange(!checked)}>
  <span>{label}</span>
  <span class={['track', { on: checked }]} aria-hidden="true"><span class="thumb"></span></span>
</button>

<style>
  .row {
    width: 100%;
    min-height: var(--touch-min);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    background: none;
    border: none;
    color: var(--color-text-main);
    font-size: var(--font-size-body);
    text-align: left;
    cursor: pointer;
  }

  .track {
    flex-shrink: 0;
    width: 52px;
    height: 30px;
    padding: 3px;
    border-radius: var(--radius-pill);
    background: var(--color-button-secondary-bg);
    border: 1px solid var(--color-border-subtle);
    display: flex;
    transition: background var(--duration-fast) var(--easing-soft);
  }

  .thumb {
    width: 22px;
    height: 22px;
    border-radius: var(--radius-pill);
    background: var(--color-text-sub);
    transition:
      transform var(--duration-fast) var(--easing-soft),
      background var(--duration-fast) var(--easing-soft);
  }

  .on {
    background: var(--color-accent-main);
    border-color: var(--color-accent-main);
  }

  .on .thumb {
    background: var(--color-text-on-accent);
    transform: translateX(22px);
  }
</style>
