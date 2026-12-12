import { describe, expect, it } from 'vitest';
import { copy } from './copy';

describe('inbox copy: the header of a manager view', () => {
  it('names artists and creators for the label', () => {
    expect(copy.managerHeader('Velar Music', { artist: 13, creator: 10 })).toBe(
      'Velar Music. 13 artists and 10 creators on the roster. Example.',
    );
  });

  it('leaves out a kind the manager does not have', () => {
    expect(copy.managerHeader('Vireo Talent', { artist: 0, creator: 8 })).toBe('Vireo Talent. 8 creators on the roster. Example.');
    expect(copy.managerHeader('Velar Music', { artist: 13, creator: 0 })).toBe('Velar Music. 13 artists on the roster. Example.');
  });

  it('uses the singular forms', () => {
    expect(copy.managerHeader('Velar Music', { artist: 1, creator: 1 })).toBe(
      'Velar Music. 1 artist and 1 creator on the roster. Example.',
    );
  });
});
