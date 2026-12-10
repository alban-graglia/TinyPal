import { beforeEach, describe, expect, it } from 'vitest';
import { go, goBack, nav, setLeaveGuard } from '../../src/app/navigation.svelte';

beforeEach(() => {
  nav.screen = 'home';
  nav.previous = 'home';
  nav.editor = {};
});

describe('navigation', () => {
  it('va vers un écran et retient le précédent', () => {
    go('pick');
    expect(nav.screen).toBe('pick');
    expect(nav.previous).toBe('home');
  });

  it('transmet l’idée à transformer à l’éditeur', () => {
    go('editor', { ideaId: 'idee-1' });
    expect(nav.editor).toEqual({ ideaId: 'idee-1' });
    go('home');
    expect(nav.editor).toEqual({});
  });

  it('goBack revient à l’écran précédent', () => {
    go('drawer');
    go('editor');
    goBack();
    expect(nav.screen).toBe('drawer');
  });
});

describe('garde de sortie (« Garder cette quête en brouillon ? »)', () => {
  it('une garde qui refuse retient la navigation, puis proceed() part', () => {
    go('editor');
    let proceed: (() => void) | null = null;
    setLeaveGuard((p) => {
      proceed = p;
      return false;
    });

    go('home');
    expect(nav.screen).toBe('editor');
    expect(proceed).not.toBeNull();

    proceed!();
    expect(nav.screen).toBe('home');
  });

  it('une garde qui accepte laisse partir tout de suite', () => {
    go('editor');
    setLeaveGuard(() => true);
    go('pick');
    expect(nav.screen).toBe('pick');
  });

  it('la garde disparaît en quittant l’écran (elle ne bloque pas l’écran suivant)', () => {
    go('editor');
    let calls = 0;
    setLeaveGuard(() => {
      calls++;
      return true;
    });
    go('home');
    go('pick');
    expect(calls).toBe(1);
  });

  it('retirer la garde la désactive', () => {
    go('editor');
    const remove = setLeaveGuard(() => false);
    remove();
    go('home');
    expect(nav.screen).toBe('home');
  });
});
