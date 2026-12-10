/**
 * Date en mots simples pour le tiroir : « aujourd'hui », « hier », « il y a 3 jours »…
 * Le nombre de jours vient de core (règle des 4 h) ; ici on ne fait que choisir le texte.
 */
import { daysAgo } from '../core/gamification';
import { t } from '../i18n';

export function relativeDay(iso: string, now = new Date()): string {
  const days = daysAgo(new Date(iso), now);
  if (days <= 0) return t.drawer.today;
  if (days === 1) return t.drawer.yesterday;
  if (days < 7) return t.drawer.daysAgo(days);
  if (days < 14) return t.drawer.lastWeek;
  return t.drawer.longAgo;
}
