// Copy for the booking summary and its documents. Strings come verbatim from docs/02-product.md (A5).
// Marks such as {tax} are filled with `Money` components by `fill()`.
import { APP_NAME } from '@shared/constants';
import { formatCount } from '@shared/format';

export const copy = {
  title: 'Booking summary',
  tag: 'Demo. Templates. Nothing is paid, signed or filed.',
  backToTracker: 'Back to the tracker',

  // States
  partial: (open: number) =>
    open === 1
      ? '1 offer still open. This summary covers accepted offers only.'
      : `${formatCount(open)} offers still open. This summary covers accepted offers only.`,
  empty: 'No accepted offers yet.',

  // The invoice block
  invoiceHeading: 'Invoice',
  issuer: `Issuer: ${APP_NAME}`,
  subtotal: 'Talent subtotal',
  fee: (pct: number) => `Platform fee ${pct}%`,
  total: 'Invoice total',
  previewInvoice: 'Preview invoice',

  // Contracting rows
  contractingHeading: 'How each one is contracted',
  company: (manager: string) => `Through ${manager}'s company. They invoice. No withholding.`,
  individual:
    'Individual. Copyright-assignment contract. Income tax 10% of 60% = 6% withheld at source: {tax}. Receives {net}.',
  previewContract: 'Preview contract',

  // The counters row, one entry per sentence; the marks are filled with figures. With no budget it ends after the tax.
  counters: (creators: number, contracts: number, hasBudget: boolean) => [
    creators === 1 ? '{creators} creator.' : '{creators} creators.',
    '{invoices} invoice.',
    contracts === 1 ? '{contracts} contract.' : '{contracts} contracts.',
    '{tax} tax worked out.',
    ...(hasBudget ? ['{used} of {budget} used, {left} left.'] : []),
  ],

  // The overline of the budget meter in the side column
  budget: 'Budget',

  // The contract preview (Romanian titles with "(model)", body in English: decision B11)
  contractTitle: {
    copyright_assignment: 'Contract de cesiune a drepturilor de autor (model)',
    services_agreement: 'Contract de prestări servicii (model)',
  },
  watermark: 'MODEL',
  print: 'Print',

  // The invoice preview on paper
  invoiceTitle: 'Factură (model)',
  invoice: {
    issuer: 'Issuer',
    billedTo: 'Billed to',
    issued: (date: string) => `Issued ${date}`,
    due: (date: string) => `Due ${date}`,
    description: 'Description',
    amount: 'Amount',
  },
  contract: {
    brand: 'Brand',
    creator: 'Creator',
    viaFor: (manager: string, name: string) => `${manager} for ${name}`,
    deliverable: 'Deliverable',
    due: 'Due date',
    fee: 'Fee',
    withheld: (pct: number) => `Income tax withheld at source (${pct}%)`,
    net: 'Net',
    invoicedBy: (manager: string) => `Invoiced by ${manager}`,
  },
} as const;
