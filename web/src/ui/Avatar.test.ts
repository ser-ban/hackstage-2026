import { describe, expect, it } from 'vitest';
import { monogram } from './Avatar';

describe('monogram', () => {
  it('takes the first letters of the first two words, uppercase', () => {
    expect(monogram('tiktok:ada.solc', 'Ada Solc').initials).toBe('AS');
    expect(monogram('x', 'velar music group').initials).toBe('VM');
  });

  it('takes the first two letters of a single word', () => {
    expect(monogram('tiktok:tavo', 'TAVO').initials).toBe('TA');
  });

  it('gives the same colours for the same id, from the ten fixed hues', () => {
    const a = monogram('tiktok:tavo', 'TAVO');
    const b = monogram('tiktok:tavo', 'Someone Else');
    expect(a.fill).toBe(b.fill);
    expect(a.text).toBe(b.text);
    const hue = Number(/hsl\((\d+) /.exec(a.fill)?.[1]);
    expect([0, 18, 95, 140, 165, 190, 210, 225, 310, 335]).toContain(hue);
  });
});
