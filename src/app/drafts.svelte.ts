/**
 * Brouillons gardés en mémoire tant que l'appli est ouverte :
 * changer d'écran (ex. ouvrir les réglages, revenir à l'accueil) ne fait jamais perdre ce qui a été tapé.
 */
export const drafts = $state({
  /** Texte du vide-cerveau pas encore noté. Vidé seulement quand l'idée est notée. */
  brainDump: '',
});
