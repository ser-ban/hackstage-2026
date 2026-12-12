import { WITHHOLDING_BPS } from '@shared/constants';
import type { DealDocuments, DealLine } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { Dialog, Money, Paper } from '@/ui';
import { copy } from './copy';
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
      {line !== null ? (
        <Paper title={copy.contractTitle[line.contractType]} watermark={copy.watermark} footnote={deal.disclaimer}>
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-8 gap-y-3">
            {deal.brand ? (
              <>
                <dt className="text-fg-3">{copy.contract.brand}</dt>
                <dd className="m-0">
                  {deal.brand.name}, {deal.brand.contact}
                </dd>
              </>
            ) : null}
            <dt className="text-fg-3">{copy.contract.creator}</dt>
            <dd className="m-0">
              {line.viaManager !== null ? copy.contract.viaFor(line.viaManager, line.creator.name) : line.creator.name}
            </dd>
            <dt className="text-fg-3">{copy.contract.deliverable}</dt>
            <dd className="m-0">{deliverableLabel(line.deliverable.type, line.deliverable.qty)}</dd>
            <dt className="text-fg-3">{copy.contract.due}</dt>
            <dd className="m-0">{formatDate(line.dueDate)}</dd>
            <dt className="text-fg-3">{copy.contract.fee}</dt>
            <dd className="m-0">
              <Money cents={line.feeCents} size="sm" />
            </dd>
            {line.payee === 'individual' ? (
              <>
                <dt className="text-fg-3">{copy.contract.withheld(WITHHOLDING_BPS / 100)}</dt>
                <dd className="m-0">
                  <Money cents={line.withheldCents} size="sm" negative />
                </dd>
                <dt className="text-fg-3">{copy.contract.net}</dt>
                <dd className="m-0">
                  <Money cents={line.netToPayeeCents} size="sm" />
                </dd>
              </>
            ) : null}
          </dl>
          {line.payee === 'company' && line.viaManager !== null ? (
            <p className="m-0 mt-3">{copy.contract.invoicedBy(line.viaManager)}</p>
          ) : null}
        </Paper>
      ) : null}
    </Dialog>
  );
}
