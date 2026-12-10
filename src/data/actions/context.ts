import type { IdFactory, Rng } from '../../core/gamification';
import type { Result } from '../../core/rules';
import type { TinyPalDb } from '../db';
import { repositories, type Repositories } from '../repositories';

/** Ce dont les actions ont besoin. L'heure, le hasard et les identifiants sont remplaçables pour les tests. */
export interface ActionDeps {
  now: () => Date;
  rng: Rng;
  newId: IdFactory;
}

export const defaultDeps: ActionDeps = {
  now: () => new Date(),
  rng: Math.random,
  newId: () => crypto.randomUUID(),
};

export interface ActionContext extends ActionDeps {
  db: TinyPalDb;
  repos: Repositories;
}

export function actionContext(db: TinyPalDb, deps: Partial<ActionDeps> = {}): ActionContext {
  return { ...defaultDeps, ...deps, db, repos: repositories(db) };
}

/** Sert à annuler la transaction quand l'action est refusée en cours de route. */
class Refused<R> extends Error {
  constructor(readonly result: R) {
    super('action refusée');
  }
}

/**
 * Lance `work` dans une transaction qui couvre toutes les tables : tout ou rien.
 * Si `work` renvoie un refus, tout ce qu'elle a déjà écrit est annulé.
 * Si elle plante (base indisponible…), tout est annulé aussi et l'erreur remonte.
 */
export async function inTransaction<R extends Result<unknown, string>>(
  ctx: ActionContext,
  work: () => Promise<R>,
): Promise<R> {
  const { db } = ctx;
  try {
    return await db.transaction('rw', [db.quests, db.brainDumps, db.events, db.meta], async () => {
      const result = await work();
      if (!result.ok) throw new Refused(result);
      return result;
    });
  } catch (error) {
    if (error instanceof Refused) return error.result as R;
    throw error;
  }
}
