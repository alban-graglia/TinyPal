/**
 * Amplitude des mouvements : 1 = normal, 0 = animations réduites (réglage du téléphone ou de l'appli).
 * Lit la variable CSS --motion-scale posée par le thème.
 */
export function motionScale(): number {
  if (typeof document === 'undefined') return 1;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--motion-scale');
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : 1;
}
