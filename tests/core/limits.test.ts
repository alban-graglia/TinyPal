import { describe, expect, it } from 'vitest';
import {
  cleanBrainDumpText,
  cleanQuestTitle,
  cleanStepText,
  questTitleFromIdea,
  textLength,
} from '../../src/core/rules';

describe('titre proposé depuis une idée', () => {
  it('les sauts de ligne deviennent des espaces (le titre tient sur une ligne)', () => {
    expect(questTitleFromIdea('Ranger le bureau\nvider la tasse\r\n\n  trier les papiers ')).toBe(
      'Ranger le bureau vider la tasse trier les papiers',
    );
  });

  it('coupé à 80 caractères, emoji comptés pour 1, sans espace final', () => {
    const title = questTitleFromIdea(`${'😀'.repeat(79)}\nsuite`);
    expect(title).toBe('😀'.repeat(79));
    expect(textLength(questTitleFromIdea('a '.repeat(100)))).toBeLessThanOrEqual(80);
  });
});

describe('titre de quête', () => {
  it('retire les espaces autour', () => {
    expect(cleanQuestTitle('  Ranger mon bureau  ')).toEqual({ ok: true, value: 'Ranger mon bureau' });
  });

  it('un titre fait d’espaces seulement est vide', () => {
    expect(cleanQuestTitle('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(cleanQuestTitle('')).toEqual({ ok: false, reason: 'empty' });
  });

  it('80 caractères acceptés, 81 refusés', () => {
    expect(cleanQuestTitle('a'.repeat(80)).ok).toBe(true);
    expect(cleanQuestTitle('a'.repeat(81))).toEqual({ ok: false, reason: 'too_long' });
  });

  it('les espaces retirés ne comptent pas dans la limite', () => {
    expect(cleanQuestTitle(`  ${'a'.repeat(80)}  `).ok).toBe(true);
  });
});

describe('texte de micro-étape', () => {
  it('120 caractères acceptés, 121 refusés', () => {
    expect(cleanStepText('a'.repeat(120)).ok).toBe(true);
    expect(cleanStepText('a'.repeat(121))).toEqual({ ok: false, reason: 'too_long' });
  });

  it('vide refusé', () => {
    expect(cleanStepText(' \n ')).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('idée du vide-cerveau', () => {
  it('500 caractères acceptés, 501 refusés', () => {
    expect(cleanBrainDumpText('a'.repeat(500)).ok).toBe(true);
    expect(cleanBrainDumpText('a'.repeat(501))).toEqual({ ok: false, reason: 'too_long' });
  });

  it('garde les retours à la ligne à l’intérieur', () => {
    expect(cleanBrainDumpText(' idée\nsuite ')).toEqual({ ok: true, value: 'idée\nsuite' });
  });
});

describe('longueur d’un texte', () => {
  it('un emoji compte pour 1 caractère', () => {
    expect(textLength('🦝')).toBe(1);
    expect(cleanQuestTitle('🦝'.repeat(80)).ok).toBe(true);
  });
});
