<script lang="ts">
  // Page d'aperçu provisoire (étape 10) : vérifier le thème, la police et les images.
  // Elle sera remplacée par les vrais écrans à l'étape 12.
  import { t } from '../i18n';
  import { COMPANIONS, ENERGIES, MOODS, companionUrl, energySvg } from '../ui/assets';

  const swatches = [
    'bg-main',
    'bg-card',
    'text-main',
    'text-sub',
    'accent-main',
    'accent-reward',
    'button-secondary-bg',
    'border-subtle',
    'xp-track',
    'bubble-border',
    'energy-low',
    'energy-normal',
    'energy-high',
  ];
</script>

<main>
  <h1>{t.preview.title}</h1>

  <section>
    <h2>{t.preview.colors}</h2>
    <div class="swatches">
      {#each swatches as name (name)}
        <div class="swatch">
          <span class="chip" style:background={`var(--color-${name})`}></span>
          <code>{name}</code>
        </div>
      {/each}
      <div class="swatch">
        <span class="chip" style:background="var(--gradient-xp-fill)"></span>
        <code>xp-fill</code>
      </div>
    </div>
  </section>

  <section>
    <h2>{t.preview.typography}</h2>
    <p class="screen-title">{t.firstUse.title}</p>
    <p class="quest-title">{t.questEditor.titlePlaceholder}</p>
    <p>{t.preview.sampleText}</p>
    <p class="caption">{t.activeQuest.stepOf(2, 5)} · {t.energy.duration(10)}</p>
    <p><em>{t.preview.sampleItalic}</em></p>
  </section>

  <section>
    <h2>{t.preview.bubble}</h2>
    <p class="bubble">{t.activeQuest.stepDoneBubble(1, 25, 4)}</p>
  </section>

  <section>
    <h2>{t.preview.energies}</h2>
    <div class="row">
      {#each ENERGIES as energy (energy)}
        <div class="energy" style:color={`var(--color-energy-${energy})`}>
          <!-- SVG de nos propres fichiers (src/assets), pas une donnée utilisateur. -->
          {@html energySvg(energy)}
          <span>{t.energy.label[energy]}</span>
        </div>
      {/each}
    </div>
  </section>

  <section>
    <h2>{t.preview.companions}</h2>
    {#each COMPANIONS as companion (companion)}
      <h3>{t.companions.name[companion]}</h3>
      <div class="row">
        {#each MOODS as mood (mood)}
          <figure>
            <img src={companionUrl(companion, mood)} alt={`${t.companions.name[companion]} ${mood}`} />
            <figcaption>{mood}</figcaption>
          </figure>
        {/each}
      </div>
    {/each}
  </section>
</main>

<style>
  main {
    max-width: 480px;
    margin: 0 auto;
    padding: var(--screen-padding);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }
  h1 {
    font-size: var(--font-size-screen-title);
  }
  h2 {
    font-size: var(--font-size-body);
    color: var(--color-text-sub);
    margin-bottom: var(--space-2);
  }
  h3 {
    font-size: var(--font-size-body);
    margin: var(--space-3) 0 var(--space-2);
  }
  section {
    background: var(--color-bg-card);
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-card);
    padding: var(--space-3);
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-2);
  }
  .swatch {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-caption);
  }
  .chip {
    width: 32px;
    height: 32px;
    border-radius: var(--radius-tile);
    border: 1px solid var(--color-border-subtle);
    flex-shrink: 0;
  }
  .screen-title {
    font-size: var(--font-size-screen-title);
    font-weight: var(--font-weight-bold);
    line-height: var(--line-height-title);
  }
  .quest-title {
    font-size: var(--font-size-quest-title);
    font-weight: var(--font-weight-bold);
  }
  .caption {
    font-size: var(--font-size-caption);
    color: var(--color-text-sub);
  }
  .bubble {
    background: var(--color-bubble-bg);
    border: 2px solid var(--color-bubble-border);
    color: var(--color-bubble-text);
    border-radius: var(--radius-bubble);
    padding: var(--space-2) var(--space-3);
    font-size: var(--font-size-bubble);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .energy {
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: var(--font-size-caption);
    flex: 1;
  }
  .energy span {
    color: var(--color-text-sub);
  }
  figure {
    margin: 0;
    width: 72px;
    text-align: center;
    font-size: var(--font-size-caption);
    color: var(--color-text-sub);
  }
</style>
