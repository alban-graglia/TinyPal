/** Résultat d'une opération qui peut être refusée, sans lancer d'erreur. */
export type Result<T, E extends string = string> =
  | { ok: true; value: T }
  | { ok: false; reason: E };

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const refuse = <E extends string>(reason: E): { ok: false; reason: E } => ({
  ok: false,
  reason,
});
