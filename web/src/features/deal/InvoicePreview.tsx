import { APP_NAME } from '@shared/constants';
import type { DealDocuments } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { Dialog, Money, Paper } from '@/ui';
import { copy } from './copy';
import { PrintButton } from './PrintButton';

export interface InvoicePreviewProps {
  deal: DealDocuments;
  open: boolean;
  onClose: () => void;
}

/** The campaign's one invoice as a template on paper. Every figure is read from the deal object; no VAT amount. */
export function InvoicePreview({ deal, open, onClose }: InvoicePreviewProps) {
  const { totals, invoice } = deal;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} title={copy.previewInvoice} size="md" footer={<PrintButton />}>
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
        </dl>

        <table className="mt-7 w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-3">
              <th scope="col" className="px-3 py-2 text-micro text-fg-3">
                {copy.invoice.description}
              </th>
              <th scope="col" className="px-3 py-2 text-right text-micro text-fg-3">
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
            <tr className="border-t-2 border-money-rule">
              <td className="px-3 py-3.5 text-h3 text-money">{copy.total}</td>
              <td className="px-3 py-3.5 text-right">
                <Money cents={totals.totalCents} size="lg" tone="gold" />
                <span className="ml-3 text-label text-fg-3">{deal.vatNote}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </Paper>
    </Dialog>
  );
}
