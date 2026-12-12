import { describe, expect, it } from 'vitest';
import { copy } from './copy';

describe('booking summary copy', () => {
  it('writes the counters row of the stage example', () => {
    expect(copy.counters(2, 2, true).join(' ')).toBe(
      '{creators} creators. {invoices} invoice. {contracts} contracts. {tax} income tax withheld (estimate). {used} of {budget} used, {left} left.',
    );
  });

  it('uses the singular forms', () => {
    expect(copy.counters(1, 1, true).slice(0, 3)).toEqual(['{creators} creator.', '{invoices} invoice.', '{contracts} contract.']);
  });

  it('ends after the tax when there is no budget', () => {
    expect(copy.counters(3, 3, false).join(' ')).toBe('{creators} creators. {invoices} invoice. {contracts} contracts. {tax} income tax withheld (estimate).');
  });

  it('says by how much the campaign is over its budget, not a negative amount left', () => {
    expect(copy.counters(2, 2, true, true).at(-1)).toBe('{used} of {budget} used, {over} over.');
    expect(copy.counters(2, 2, false, true).join(' ')).not.toContain('{over}');
  });

  it('counts the papers of the booking pack', () => {
    expect(copy.packCount(1)).toBe('The invoice, its statement and 1 contract. One page each.');
    expect(copy.packCount(5)).toBe('The invoice, its statement and 5 contracts. One page each.');
  });

  it('names the tax, shows its working and says what it leaves out (decision B7)', () => {
    expect(copy.individual).toBe('Individual. Copyright-assignment contract. Income tax withheld at source, 6% of the fee: {tax}. Receives {net}.');
    expect(copy.individualNote(6)).toBe(
      'The 6% is 10% of 60% of the fee (40% flat-rate deduction). Withheld by Lyren, the payer of the fee. Social contributions not included.',
    );
    for (const note of [copy.statement.note, copy.contract.withheldNote]) {
      expect(note).toContain('Withheld by Lyren, the payer of the fee.');
      expect(note).toContain('Social contributions not included.');
      expect(note).toContain('Calculated in lei at payment.');
    }
  });

  it('says who contracts, who is invoiced and who withholds: the product (decision B14)', () => {
    expect(copy.company('Velar Music')).toBe("Through Velar Music's company. They invoice Lyren. No withholding.");
    expect(copy.statement.viaCompany('Velar Music')).toBe("Through Velar Music's company, which invoices Lyren.");
    expect(copy.contract.partiesValue('Ada Solc')).toBe('Lyren, as payer of the fee, and Ada Solc');
    expect(copy.contract.invoicedBy('Velar Music')).toBe('Velar Music invoices Lyren. No withholding.');
    expect(copy.statement.lead).toContain('Lyren is the payer of each fee.');
  });

  it('keeps the words of decision B7 out of every string, except the two fixed sentences', () => {
    const strings: string[] = [];
    const walk = (value: unknown) => {
      if (typeof value === 'string') strings.push(value);
      else if (typeof value === 'function') strings.push(String((value as (...args: unknown[]) => unknown)('X', 'Y')));
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(copy);
    const text = strings.filter((s) => s !== copy.tag).join(' ');
    expect(text).not.toMatch(/legal advice|guaranteed|official|compliant|\bsigned\b|\bpaid\b|\bfiled\b/i);
  });

  it('writes the partial notice for one and for several open offers', () => {
    expect(copy.partial(1)).toBe('1 offer still open. This summary covers accepted offers only.');
    expect(copy.partial(3)).toBe('3 offers still open. This summary covers accepted offers only.');
  });
});
