import { useCallback, useRef, useState } from 'react';
import type { DealDocuments } from '@shared/contracts';
import { Dialog, Money } from '@/ui';
import { copy } from './copy';
import { InvoicePaper, PayoutPaper } from './papers';
import { PrintButton } from './PrintButton';

export interface InvoicePreviewProps {
  deal: DealDocuments;
  open: boolean;
  onClose: () => void;
}

/** The campaign's one invoice as a template on paper. Every figure is read from the deal object; no VAT amount. */
export function InvoicePreview({ deal, open, onClose }: InvoicePreviewProps) {
  const { totals } = deal;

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
      {/* Two pages: the invoice, and the statement that says where its talent subtotal goes. */}
      <div className="flex flex-col gap-5">
        <InvoicePaper deal={deal} totalRef={watchTotal} />
        <PayoutPaper deal={deal} />
      </div>
    </Dialog>
  );
}
