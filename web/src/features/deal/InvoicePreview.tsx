import { useCallback, useRef, useState } from 'react';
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

  // The total is the line the invoice is opened for. When the window is too short to show the paper's own
  // total row without scrolling, the same line is pinned in the dialog's foot bar; the paper scrolls above it.
  const [pinned, setPinned] = useState(true);
  const watcher = useRef<IntersectionObserver | null>(null);
  const watchTotal = useCallback((row: HTMLTableRowElement | null) => {
    watcher.current?.disconnect();
    watcher.current = null;
    if (row === null || typeof IntersectionObserver === 'undefined') {
      setPinned(true);
      return;
    }
    watcher.current = new IntersectionObserver(([entry]) => setPinned(entry.intersectionRatio < 0.98), { threshold: [0, 0.5, 0.98, 1] });
    watcher.current.observe(row);
  }, []);

  const footer = (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {pinned ? (
        <p className="rise m-0 flex min-w-0 flex-wrap items-baseline gap-x-3">
          <span className="text-h3 text-fg-1">{copy.total}</span>
          <Money cents={totals.totalCents} size="lg" tone="gold" />
          <span className="text-label text-fg-3">{deal.vatNote}</span>
        </p>
      ) : (
        <span />
      )}
      <PrintButton />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} title={copy.previewInvoice} size="md" footer={footer}>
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
            <tr ref={watchTotal} className="border-t-2 border-money-rule">
              <td className="px-3 py-3.5 text-h3 text-money">{copy.total}</td>
              <td className="px-3 py-3.5 text-right">
                {/* The amount and its note stay whole: on a narrow sheet the note goes under the amount. */}
                <span className="inline-flex flex-wrap items-baseline justify-end gap-x-3">
                  <Money cents={totals.totalCents} size="lg" tone="gold" />
                  <span className="whitespace-nowrap text-label text-fg-3">{deal.vatNote}</span>
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </Paper>
    </Dialog>
  );
}
