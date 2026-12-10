<script lang="ts">
  import type { Energy } from '../../core/models';
  import { energySvg } from '../assets';

  interface Props {
    energy: Energy;
    /** Taille en pixels. */
    size?: number;
  }

  let { energy, size = 24 }: Props = $props();
</script>

<!-- SVG de nos propres fichiers (src/assets), pas une donnée utilisateur. -->
<span
  class="icon"
  style:color={`var(--color-energy-${energy})`}
  style:width={`${size}px`}
  style:height={`${size}px`}
  aria-hidden="true"
>
  {@html energySvg(energy)}
</span>

<style>
  .icon {
    display: inline-flex;
    flex-shrink: 0;
  }

  .icon :global(svg) {
    width: 100%;
    height: 100%;
  }
</style>
