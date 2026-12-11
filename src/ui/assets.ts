/**
 * Accès aux images de l'appli (src/assets).
 * Les compagnons sont des images (leurs couleurs ne changent pas avec le thème).
 * Les icônes d'énergie sont du SVG en texte, insérées dans la page pour prendre la couleur du thème (currentColor).
 */
import type { CompanionId, CompanionMood, Energy } from '../core/models';

const companionUrls = import.meta.glob<string>('../assets/companions/*/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

const energySvgs = import.meta.glob<string>('../assets/energy/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const COMPANIONS: readonly CompanionId[] = ['raccoon', 'otter', 'red-panda'];
export const MOODS: readonly CompanionMood[] = ['neutral', 'happy', 'focused', 'tired', 'celebrate'];
export const ENERGIES: readonly Energy[] = ['low', 'normal', 'high'];

/** URL de l'image d'un compagnon dans une humeur donnée. */
export function companionUrl(companion: CompanionId, mood: CompanionMood): string {
  const url = companionUrls[`../assets/companions/${companion}/companion-${companion}-${mood}.svg`];
  if (!url) throw new Error(`Image manquante : ${companion} ${mood}`);
  return url;
}

/** Code SVG de l'icône d'une énergie (couleur : currentColor). */
export function energySvg(energy: Energy): string {
  const svg = energySvgs[`../assets/energy/energy-${energy}.svg`];
  if (!svg) throw new Error(`Icône manquante : ${energy}`);
  return svg;
}
