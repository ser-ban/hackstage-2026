import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar, monogram, type AvatarProps } from './Avatar';
import { FACE_COLS, FACE_COUNT, FACE_ROWS, faceCell } from './faces';
import { FACE_OF } from './faces/map';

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
    expect([0, 18, 95, 140, 165, 190, 210, 225, 75, 350]).toContain(hue);
  });
});

describe('faces on avatars (trial, CLAUDE.md rule 9)', () => {
  const html = (props: AvatarProps) => renderToStaticMarkup(createElement(Avatar, props));

  it('shows a face for a profile of the example roster, over its monogram', () => {
    const out = html({ id: 'tiktok:ada.solc', name: 'Ada Solc' });
    expect(out).toContain('data-face="1"');
    expect(out).toContain('AS'); // the initials stay underneath, for when the picture has not loaded
    expect(out).toContain('aria-label="Ada Solc"');
  });

  it('shows the monogram alone when the caller says the profile may be a real account', () => {
    expect(html({ id: 'tiktok:ada.solc', name: 'Ada Solc', photo: false })).not.toContain('data-face');
  });

  it('gives no face to an id that is not in the table: a real account, a team member', () => {
    for (const id of ['instagram:some.real.account', 'team:serban', '']) {
      expect(faceCell(id)).toBe(-1);
      expect(html({ id, name: 'Someone Real' })).not.toContain('data-face');
    }
  });

  it('keeps every cell of the table inside the picture, and the two portraits the roster already had', () => {
    expect(faceCell('tiktok:tavo')).toBe(0);
    expect(faceCell('tiktok:ada.solc')).toBe(1);
    expect(FACE_COLS * FACE_ROWS).toBeGreaterThanOrEqual(FACE_COUNT);
    for (const cell of Object.values(FACE_OF)) {
      expect(Number.isInteger(cell)).toBe(true);
      expect(cell).toBeGreaterThanOrEqual(0);
      expect(cell).toBeLessThan(FACE_COUNT);
    }
  });

  it('gives no two profiles the same face', () => {
    const cells = Object.values(FACE_OF);
    expect(new Set(cells).size).toBe(cells.length);
  });
});
