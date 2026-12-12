// Copy for the booking summary and its documents. Strings come verbatim from docs/02-product.md (A5).
// Marks such as {tax} are filled with `Money` components by `fill()`.
import { APP_NAME } from '@shared/constants';
import { formatCount } from '@shared/format';

/** Who withholds, said the same way wherever the withholding is shown (decision B14). */
const WITHHELD_BY = `Withheld by ${APP_NAME}, the payer of the fee.`;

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
  // Every campaign's model invoice carries the same example number, so the summary marks it as a model.
  invoiceNumber: (number: string) => `${number} (model)`,
  subtotal: 'Talent subtotal',
  fee: (pct: number) => `Platform fee ${pct}%`,
  total: 'Invoice total',
  previewInvoice: 'Preview invoice',

  // Contracting rows
  contractingHeading: 'How each one is contracted',
  // Decision B14: the product contracts the creators and is the payer of their fees.
  company: (manager: string) => `Through ${manager}'s company. They invoice ${APP_NAME}. No withholding.`,
  individual: 'Individual. Copyright-assignment contract. Income tax withheld at source, 6% of the fee: {tax}. Receives {net}.',
  // The working of the 6% and its two limits (decision B7), under the sentence of an individual's row.
  individualNote: (pct: number) =>
    `The ${pct}% is 10% of 60% of the fee (40% flat-rate deduction). ${WITHHELD_BY} Social contributions not included.`,
  // One line under the rows: the label every sponsored post carries.
  adLabel: 'Sponsored posts carry a visible advertising label: #publicitate, #ad or "parteneriat plătit".',
  previewContract: 'Preview contract',

  // The counters row, one entry per sentence; the marks are filled with figures. With no budget it ends after the tax, the only tax the screen works out.
  // Over the budget the last sentence says by how much, not a negative amount left.
  counters: (creators: number, contracts: number, hasBudget: boolean, over = false) => [
    creators === 1 ? '{creators} creator.' : '{creators} creators.',
    '{invoices} invoice.',
    contracts === 1 ? '{contracts} contract.' : '{contracts} contracts.',
    '{tax} income tax withheld (estimate).',
    ...(hasBudget ? [over ? '{used} of {budget} used, {over} over.' : '{used} of {budget} used, {left} left.'] : []),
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
  // The invoice's second page: where the talent subtotal goes, creator by creator. The title is Romanian
  // with "(model)", the body English (decision B11). Vocabulary of B7: "worked out".
  statementTitle: 'Anexă la factură (model)',
  statement: {
    lead: `Where the talent subtotal of this invoice goes, creator by creator. ${APP_NAME} is the payer of each fee. Worked out from the accepted offers.`,
    invoice: (number: string) => `Invoice ${number}`,
    creator: 'Creator',
    contracted: 'Contracted',
    fee: 'Fee',
    withheld: (pct: number) => `Income tax withheld at source (${pct}%)`,
    // Under the table, when a line has tax withheld: who withholds, what is left out, the currency.
    note: `${WITHHELD_BY} Social contributions not included. Calculated in lei at payment.`,
    toPayee: 'To the payee',
    viaCompany: (manager: string) => `Through ${manager}'s company, which invoices ${APP_NAME}.`,
    individual: 'Individual. Copyright-assignment contract.',
    due: (date: string) => `Due ${date}`,
    none: 'None',
    payee: (name: string) => `to ${name}`,
  },
  // One line on the invoice that points at the statement, and the campaign the invoice is for.
  campaign: 'Campaign',
  seeStatement: `The talent subtotal is the creators' fees, which ${APP_NAME} would pass on to each payee. The next page shows how each creator is contracted, what is withheld and what each payee receives.`,

  // The pack: the invoice, its statement and every contract in one dialog, one print.
  openPack: 'Open the booking pack',
  packTitle: 'Booking pack',
  packCount: (contracts: number) =>
    contracts === 1 ? 'The invoice, its statement and 1 contract. One page each.' : `The invoice, its statement and ${formatCount(contracts)} contracts. One page each.`,
  printPack: 'Print the pack',

  // The parties are the product, as payer of the fee, and the creator or the manager's company
  // (decision B14). The brand is named as the beneficiary, not as a party.
  contract: {
    parties: 'Parties',
    partiesValue: (other: string) => `${APP_NAME}, as payer of the fee, and ${other}`,
    brand: 'Beneficiary',
    // It promises nothing the paper leaves open: the rights are a placeholder three rows lower.
    brandNote: 'The brand of the campaign. The content is made for it. Rights and uses are set out below.',
    viaFor: (manager: string, name: string) => `${manager} for ${name}`,
    deliverable: 'Deliverable',
    due: 'Due date',
    // Two terms an assignment contract names and the offer does not carry: shown as placeholders.
    rights: 'Rights and uses',
    duration: 'Duration and territory',
    placeholder: 'To be agreed by the parties. Template placeholder.',
    adLabel: 'Advertising label',
    adLabelTerm: 'Each sponsored post carries a visible label: #publicitate, #ad or "parteneriat plătit".',
    fee: 'Fee',
    withheld: (pct: number) => `Income tax withheld at source (${pct}%)`,
    net: 'Net',
    // Under the terms of an individual's contract: who withholds, what is left out, the currency.
    withheldNote: `${WITHHELD_BY} Social contributions not included. Calculated in lei at payment.`,
    invoicedBy: (manager: string) => `${manager} invoices ${APP_NAME}. No withholding.`,
  },
} as const;
