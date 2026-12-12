import type { DealDocuments } from '@shared/contracts';
import { Dialog } from '@/ui';
import { copy } from './copy';
import { ContractPaper, InvoicePaper, PayoutPaper } from './papers';
import { PrintButton } from './PrintButton';

export interface PackPreviewProps {
  deal: DealDocuments;
  open: boolean;
  onClose: () => void;
}

/**
 * The booking pack: the invoice, its statement and the contract of every accepted creator, in one
 * dialog. One Print sends them all, a page each (the shared print rules break before every paper).
 */
export function PackPreview({ deal, open, onClose }: PackPreviewProps) {
  const footer = (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="m-0 text-label text-fg-2">{copy.packCount(deal.lines.length)}</p>
      <PrintButton label={copy.printPack} />
    </div>
  );
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} title={copy.packTitle} size="md" footer={footer}>
      <div className="flex flex-col gap-5" data-pack="">
        <InvoicePaper deal={deal} />
        <PayoutPaper deal={deal} />
        {deal.lines.map((line) => (
          <ContractPaper key={line.offerId} brand={deal.brand} line={line} disclaimer={deal.disclaimer} campaign={deal.briefTitle} />
        ))}
      </div>
    </Dialog>
  );
}
