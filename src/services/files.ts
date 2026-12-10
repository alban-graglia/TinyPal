/**
 * Fichiers : télécharger une sauvegarde, lire un fichier choisi.
 * Seul endroit qui touche au téléchargement du navigateur (Capacitor pourra le remplacer plus tard).
 */

/** Propose le téléchargement d'un fichier texte (ex. la sauvegarde JSON). */
export function downloadTextFile(fileName: string, text: string, type = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Laisse au navigateur le temps de démarrer le téléchargement avant de libérer le fichier.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lit le contenu texte d'un fichier choisi par l'utilisateur. */
export function readTextFile(file: File): Promise<string> {
  return file.text();
}
