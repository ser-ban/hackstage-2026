import type { DealDocuments, DealLine } from '@shared/contracts';
import { Dialog } from '@/ui';
import { copy } from './copy';
import { ContractPaper } from './papers';
import { PrintButton } from './PrintButton';

export interface ContractPreviewProps {
  deal: DealDocuments;
  /** The line whose contract is open; null closes the dialog. */
  line: DealLine | null;
  onClose: () => void;
}

/** The contract of one line as a template on paper, filled from the deal object. Nothing is computed here. */
export function ContractPreview({ deal, line, onClose }: ContractPreviewProps) {
  return (
    <Dialog open={line !== null} onOpenChange={(open) => !open && onClose()} title={copy.previewContract} size="md" footer={<PrintButton />}>
      {line !== null ? <ContractPaper brand={deal.brand} line={line} disclaimer={deal.disclaimer} campaign={deal.briefTitle} /> : null}
    </Dialog>
  );
}
