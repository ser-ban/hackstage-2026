import { describe, expect, it } from 'vitest';
import { briefWithoutMoney } from './brief';

describe('briefWithoutMoney', () => {
  it('drops the budget sentence of the stage brief and keeps the rest as written', () => {
    const text =
      'Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta. 12.000 EUR.';
    const shown = briefWithoutMoney(text);
    expect(shown).toBe(
      'Lansăm o băutură energizantă fără zahăr înainte de sezonul de festivaluri. Public 18-24, TikTok întâi, București, Cluj și Constanța. Vrem creatori care chiar ar folosi produsul și un artist care urcă pe scenă vara asta.',
    );
    expect(shown).not.toMatch(/EUR|€/);
  });

  it('handles the other ways a brief names money', () => {
    expect(briefWithoutMoney('A launch for students. Budget €5,000. Two reels.')).toBe('A launch for students. Two reels.');
    expect(briefWithoutMoney('Buget 3000 de euro pentru tot.')).toBe('');
    expect(briefWithoutMoney('Avem 15.000 lei! Vrem trei creatori.')).toBe('Vrem trei creatori.');
    expect(briefWithoutMoney('No amount here.')).toBe('No amount here.');
  });
});
