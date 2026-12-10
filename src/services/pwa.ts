/**
 * Appli installable et hors-ligne : enregistre le service worker fabriqué par vite-plugin-pwa.
 * Les nouvelles versions s'installent toutes seules (au prochain lancement).
 * Échoue en silence : sans service worker, l'appli marche quand même (en ligne).
 * Capacitor pourra remplacer ce fichier plus tard.
 */
import { registerSW } from 'virtual:pwa-register';

export function setupPwa(): void {
  if (import.meta.env.DEV) return; // pas de cache pendant le développement
  try {
    registerSW({ immediate: true });
  } catch {
    // Navigateur sans service worker : rien à faire.
  }
}
