// The documents of a booked campaign, each one a `Paper`: the invoice, the statement that is its
// second page, and a contract per creator. Every figure is read from the deal object (or from a
// deal line built by shared/money); nothing is computed here. They are templates marked "(model)".
import type { Ref } from 'react';
import { APP_NAME, WITHHOLDING_BPS } from '@shared/constants';
import type { DealDocuments, DealLine } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { Money, Paper } from '@/ui';
import { copy } from './copy';

const TH = 'px-3 py-2 text-micro text-fg-3';

export interface InvoicePaperProps {
  deal: DealDocuments;
  /** Set on the total row, so a dialog can tell whether it is in view. */
  totalRef?: Ref<HTMLTableRowElement>;
}

/** The campaign's one invoice. No VAT amount: the total carries the deal's VAT note. */
export function InvoicePaper({ deal, totalRef }: InvoicePaperProps) {
  const { totals, invoice } = deal;
  return (
    <Paper
      title={copy.invoiceTitle}
      watermark={copy.watermark}
      footnote={deal.disclaimer}
      meta={
        invoice ? (
          <>
            <div>{invoice.number}</div>
            <div>{copy.invoice.issued(formatDate(invoice.issueDate))}</div>
            <div>{copy.invoice.due(formatDate(invoice.dueDate))}</div>
          </>
        ) : undefined
      }
    >
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-8 gap-y-1">
        <dt className="text-label text-fg-3">{copy.invoice.issuer}</dt>
        <dd className="m-0">{APP_NAME}</dd>
        {deal.brand ? (
          <>
            <dt className="text-label text-fg-3">{copy.invoice.billedTo}</dt>
            <dd className="m-0">
              {deal.brand.name}, {deal.brand.contact}
            </dd>
          </>
        ) : null}
        {deal.briefTitle ? (
          <>
            <dt className="text-label text-fg-3">{copy.campaign}</dt>
            <dd className="m-0">{deal.briefTitle}</dd>
          </>
        ) : null}
      </dl>

      <table className="mt-7 w-full border-collapse text-left">
        <thead>
          <tr className="bg-surface-3">
            <th scope="col" className={TH}>
              {copy.invoice.description}
            </th>
            <th scope="col" className={`${TH} text-right`}>
              {copy.invoice.amount}
            </th>
          </tr>
        </thead>
        <tbody>
          {deal.lines.map((line) => (
            <tr key={line.offerId} className="border-b border-rule-1">
              <td className="px-3 py-2.5">
                {line.creator.name}, {deliverableLabel(line.deliverable.type, line.deliverable.qty)}
              </td>
              <td className="px-3 py-2.5 text-right">
                <Money cents={line.feeCents} size="md" />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="px-3 pb-1 pt-3.5 text-label text-fg-3">{copy.subtotal}</td>
            <td className="px-3 pb-1 pt-3.5 text-right">
              <Money cents={totals.subtotalCents} size="md" />
            </td>
          </tr>
          <tr>
            <td className="px-3 pb-3.5 pt-1 text-label text-fg-3">{copy.fee(totals.platformFeeBps / 100)}</td>
            <td className="px-3 pb-3.5 pt-1 text-right">
              <Money cents={totals.platformFeeCents} size="md" />
            </td>
          </tr>
          {/* One cell across both columns: the amount column stays as wide as its amounts, not as the VAT note,
              so on a narrow sheet a description keeps its room. The note goes under the amount when it must. */}
          <tr ref={totalRef} className="border-t-2 border-money-rule">
            <td colSpan={2} className="px-3 py-3.5">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-h3 text-money">{copy.total}</span>
                <span className="ml-auto inline-flex flex-wrap items-baseline justify-end gap-x-3">
                  <Money cents={totals.totalCents} size="lg" tone="gold" />
                  <span className="whitespace-nowrap text-label text-fg-3">{deal.vatNote}</span>
                </span>
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="m-0 mt-5 text-label text-fg-3">{copy.seeStatement}</p>
    </Paper>
  );
}

/**
 * The invoice's second page: for each creator how they are contracted, the fee, what is withheld
 * at source and what the payee receives. The foot row adds up to the invoice's talent subtotal.
 */
export function PayoutPaper({ deal }: { deal: DealDocuments }) {
  const { totals, invoice } = deal;
  const pct = WITHHOLDING_BPS / 100;
  return (
    <Paper
      title={copy.statementTitle}
      watermark={copy.watermark}
      footnote={deal.disclaimer}
      meta={
        <>
          {invoice ? <div>{copy.statement.invoice(invoice.number)}</div> : null}
          {deal.briefTitle ? <div>{deal.briefTitle}</div> : null}
        </>
      }
    >
      <p className="m-0 text-fg-3">{copy.statement.lead}</p>
      {/* Fixed column shares, so names and payees keep one line; on a sheet too narrow for five columns the table scrolls sideways. */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[560px] table-fixed border-collapse text-left" data-statement="">
          <colgroup>
            <col className="w-[23%]" />
            <col className="w-[27%]" />
            <col className="w-[13%]" />
            <col className="w-[16%]" />
            <col className="w-[21%]" />
          </colgroup>
          <thead>
            <tr className="bg-surface-3">
              <th scope="col" className={TH}>
                {copy.statement.creator}
              </th>
              <th scope="col" className={TH}>
                {copy.statement.contracted}
              </th>
              <th scope="col" className={`${TH} text-right`}>
                {copy.statement.fee}
              </th>
              <th scope="col" className={`${TH} text-right`}>
                {copy.statement.withheld(pct)}
              </th>
              <th scope="col" className={`${TH} text-right`}>
                {copy.statement.toPayee}
              </th>
            </tr>
          </thead>
          <tbody>
            {deal.lines.map((line) => (
              <tr key={line.offerId} className="border-b border-rule-1 align-top" data-line={line.offerId}>
                <td className="px-3 py-2.5">
                  {line.creator.name}
                  <span className="block text-label text-fg-3">
                    {deliverableLabel(line.deliverable.type, line.deliverable.qty)}. {copy.statement.due(formatDate(line.dueDate))}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-label">
                  {line.payee === 'company' && line.viaManager !== null ? copy.statement.viaCompany(line.viaManager) : copy.statement.individual}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  <Money cents={line.feeCents} size="sm" />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {line.withheldCents > 0 ? <Money cents={line.withheldCents} size="sm" negative /> : <span className="text-label text-fg-3">{copy.statement.none}</span>}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <Money cents={line.netToPayeeCents} size="sm" />
                  <span className="block text-label text-fg-3">{copy.statement.payee(line.viaManager ?? line.creator.name)}</span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-money-rule">
              <td colSpan={2} className="px-3 py-3 text-h3">
                {copy.subtotal}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                <Money cents={totals.subtotalCents} size="md" />
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                {totals.withheldTotalCents > 0 ? <Money cents={totals.withheldTotalCents} size="md" negative /> : <span className="text-label text-fg-3">{copy.statement.none}</span>}
              </td>
              <td className="whitespace-nowrap px-3 py-3 text-right">
                <Money cents={totals.netToPayeesCents} size="md" />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {totals.withheldTotalCents > 0 ? <p className="m-0 mt-5 text-label text-fg-3">{copy.statement.note}</p> : null}
    </Paper>
  );
}

// One term of the contract: its name in a fixed column, the value beside it, a hairline between terms.
const ROW = 'grid grid-cols-1 items-baseline gap-x-8 gap-y-0.5 py-2.5 sm:grid-cols-[232px_minmax(0,1fr)]';
const TERM = 'text-label text-fg-3';

export interface ContractPaperProps {
  brand: { name: string; contact: string } | null;
  line: DealLine;
  disclaimer: string;
  /** The campaign the contract belongs to, when the caller has it. */
  campaign?: string | null;
}

/**
 * The contract of one line as a template on paper. The money comes first, directly under the
 * parties: the fee, what is withheld and what the payee receives are in view when the dialog
 * opens, also in a short window; the terms follow.
 */
export function ContractPaper({ brand, line, disclaimer, campaign }: ContractPaperProps) {
  return (
    <Paper title={copy.contractTitle[line.contractType]} watermark={copy.watermark} footnote={disclaimer}>
      <dl className="m-0 divide-y divide-rule-1 border-y border-rule-1" data-contract-money="">
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.parties}</dt>
          <dd className="m-0">
            {copy.contract.partiesValue(line.viaManager !== null ? copy.contract.viaFor(line.viaManager, line.creator.name) : line.creator.name)}
          </dd>
        </div>
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.fee}</dt>
          <dd className="m-0">
            <Money cents={line.feeCents} size="md" />
          </dd>
        </div>
        {line.payee === 'individual' ? (
          <>
            <div className={ROW}>
              <dt className={TERM}>{copy.contract.withheld(WITHHOLDING_BPS / 100)}</dt>
              <dd className="m-0">
                <Money cents={line.withheldCents} size="md" negative />
              </dd>
            </div>
            <div className={ROW}>
              <dt className={TERM}>{copy.contract.net}</dt>
              <dd className="m-0">
                <Money cents={line.netToPayeeCents} size="md" />
              </dd>
            </div>
          </>
        ) : null}
      </dl>
      {line.payee === 'company' && line.viaManager !== null ? (
        <p className="m-0 mt-3 text-fg-3" data-contract-note="">
          {copy.contract.invoicedBy(line.viaManager)}
        </p>
      ) : null}
      {line.payee === 'individual' ? (
        <p className="m-0 mt-3 text-label text-fg-3" data-contract-note="">
          {copy.contract.withheldNote}
        </p>
      ) : null}
      <dl className="m-0 mt-5 divide-y divide-rule-1 border-y border-rule-1">
        {campaign ? (
          <div className={ROW}>
            <dt className={TERM}>{copy.campaign}</dt>
            <dd className="m-0">{campaign}</dd>
          </div>
        ) : null}
        {brand ? (
          <div className={ROW}>
            <dt className={TERM}>{copy.contract.brand}</dt>
            <dd className="m-0">
              {brand.name}, {brand.contact}
              <span className="block text-label text-fg-3">{copy.contract.brandNote}</span>
            </dd>
          </div>
        ) : null}
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.deliverable}</dt>
          <dd className="m-0">{deliverableLabel(line.deliverable.type, line.deliverable.qty)}</dd>
        </div>
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.due}</dt>
          <dd className="m-0">{formatDate(line.dueDate)}</dd>
        </div>
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.rights}</dt>
          <dd className="m-0 text-fg-3">{copy.contract.placeholder}</dd>
        </div>
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.duration}</dt>
          <dd className="m-0 text-fg-3">{copy.contract.placeholder}</dd>
        </div>
        <div className={ROW}>
          <dt className={TERM}>{copy.contract.adLabel}</dt>
          <dd className="m-0">{copy.contract.adLabelTerm}</dd>
        </div>
      </dl>
    </Paper>
  );
}
