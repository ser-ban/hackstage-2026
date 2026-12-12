import { describe, expect, it } from 'vitest';
import { copy } from './copy';

describe('booking summary copy', () => {
  it('writes the counters row of the stage example', () => {
    expect(copy.counters(2, 2, true)).toBe(
      '2 creators. 1 invoice. 2 contracts. {tax} tax worked out. {used} of {budget} used, {left} left.',
    );
  });

  it('uses the singular forms', () => {
    expect(copy.counters(1, 1, true)).toBe(
      '1 creator. 1 invoice. 1 contract. {tax} tax worked out. {used} of {budget} used, {left} left.',
    );
  });

  it('ends after the tax when there is no budget', () => {
    expect(copy.counters(3, 3, false)).toBe('3 creators. 1 invoice. 3 contracts. {tax} tax worked out.');
  });

  it('writes the partial notice for one and for several open offers', () => {
    expect(copy.partial(1)).toBe('1 offer still open. This summary covers accepted offers only.');
    expect(copy.partial(3)).toBe('3 offers still open. This summary covers accepted offers only.');
  });
});
