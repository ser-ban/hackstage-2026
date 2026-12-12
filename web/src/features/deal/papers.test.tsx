import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DealDocumentsSchema } from '@shared/contracts';
import { demoDeal } from '@shared/fixtures.test-data';
import { ContractPaper, InvoicePaper, PayoutPaper } from './papers';

const deal = DealDocumentsSchema.parse(demoDeal);
const html = (node: React.ReactElement) => renderToString(node).replace(/<!-- -->/g, '');
/** The texts in page order: each one is found after the one before it, so a repeated amount is matched in its own place. */
const inOrder = (page: string, texts: string[]) => {
  let from = 0;
  for (const text of texts) {
    const at = page.indexOf(text, from);
    expect(at, `"${text}" after position ${from}`).toBeGreaterThanOrEqual(0);
    from = at + text.length;
  }
};

describe('the papers of the stage example (decision B12)', () => {
  it('the invoice: the campaign, a line per creator, subtotal, fee, total, no VAT amount', () => {
    const page = html(<InvoicePaper deal={deal} />);
    inOrder(page, ['Factură (model)', 'TAVO', '€4,000', 'Ada Solc', '€1,500', 'Talent subtotal', '€5,500', 'Platform fee 10%', '€550', 'Invoice total', '€6,050', deal.vatNote]);
    expect(page).toContain('which Lyren would pass on to each payee. The next page shows how each creator is contracted');
    // No VAT amount and no VAT rate anywhere on the invoice.
    expect(page.match(/VAT/g)).toHaveLength(1);
  });

  it('the statement: each creator with the route, the fee, what is withheld and who receives what', () => {
    const page = html(<PayoutPaper deal={deal} />);
    inOrder(page, [
      'Anexă la factură (model)',
      'TAVO',
      'Through Velar Music&#x27;s company, which invoices Lyren.',
      '€4,000',
      'None',
      'to Velar Music',
      'Ada Solc',
      'Individual. Copyright-assignment contract.',
      '€1,500',
      '−€90',
      '€1,410',
      'to Ada Solc',
      'Talent subtotal',
      '€5,500',
      '−€90',
      '€5,410',
      'Withheld by Lyren, the payer of the fee. Social contributions not included. Calculated in lei at payment.',
    ]);
  });

  it('the statement of a campaign with nothing withheld says so and carries no tax note', () => {
    const company = deal.lines.filter((line) => line.payee === 'company');
    const page = html(
      <PayoutPaper deal={{ ...deal, lines: company, totals: { ...deal.totals, subtotalCents: 400000, withheldTotalCents: 0, netToPayeesCents: 400000 } }} />,
    );
    expect(page).not.toContain('Withheld by the payer');
    expect(page).not.toContain('−€');
  });

  it('an individual\'s contract: the terms, the two placeholders, the label, the tax, the net and the limits', () => {
    const line = deal.lines.find((l) => l.payee === 'individual')!;
    const page = html(<ContractPaper brand={deal.brand} line={line} disclaimer={deal.disclaimer} campaign={deal.briefTitle} />);
    inOrder(page, [
      'Contract de cesiune a drepturilor de autor (model)',
      'Parties',
      'Lyren, as payer of the fee, and Ada Solc',
      // The money directly under the parties, so it is in view when the dialog opens.
      'Fee',
      '€1,500',
      'Income tax withheld at source (6%)',
      '−€90',
      'Net',
      '€1,410',
      'Withheld by Lyren, the payer of the fee. Social contributions not included. Calculated in lei at payment.',
      'Beneficiary',
      'ZMEU Energy',
      'The content is made for it. Rights and uses are set out below.',
      'Deliverable',
      'Due date',
      'Rights and uses',
      'To be agreed by the parties. Template placeholder.',
      'Duration and territory',
      'Advertising label',
      '#publicitate',
      deal.disclaimer,
    ]);
  });

  it('a company\'s contract: who invoices, and no tax line', () => {
    const line = deal.lines.find((l) => l.payee === 'company')!;
    const page = html(<ContractPaper brand={deal.brand} line={line} disclaimer={deal.disclaimer} />);
    expect(page).toContain('Contract de prestări servicii (model)');
    inOrder(page, ['Lyren, as payer of the fee, and Velar Music for TAVO', 'Fee', '€4,000', 'Velar Music invoices Lyren. No withholding.', 'Deliverable', 'Rights and uses', 'Advertising label']);
    expect(page).not.toContain('withheld');
    expect(page).not.toContain('Withheld');
  });
});
