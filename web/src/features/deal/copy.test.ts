import { describe, expect, it } from 'vitest';
import { copy } from './copy';

describe('booking summary copy', () => {
  it('writes the counters row of the stage example', () => {
    expect(copy.counters(2, 2, true).join(' ')).toBe(
      '{creators} creators. {invoices} invoice. {contracts} contracts. {tax} tax worked out. {used} of {budget} used, {left} left.',
    );
  });

  it('uses the singular forms', () => {
    expect(copy.counters(1, 1, true).slice(0, 3)).toEqual(['{creators} creator.', '{invoices} invoice.', '{contracts} contract.']);
  });

  it('ends after the tax when there is no budget', () => {
    expect(copy.counters(3, 3, false).join(' ')).toBe('{creators} creators. {invoices} invoice. {contracts} contracts. {tax} tax worked out.');
  });

  it('writes the partial notice for one and for several open offers', () => {
    expect(copy.partial(1)).toBe('1 offer still open. This summary covers accepted offers only.');
    expect(copy.partial(3)).toBe('3 offers still open. This summary covers accepted offers only.');
  });
});
