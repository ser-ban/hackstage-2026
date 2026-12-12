import { WITHHOLDING_BPS } from '@shared/constants';
import type { DealDocuments, DealLine } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { Dialog, Money, Paper } from '@/ui';
import { copy } from './copy';
import { PrintButton } from './PrintButton';

// One term of the contract: its name in a fixed column, the value beside it, a hairline between terms.
const ROW = 'grid grid-cols-1 items-baseline gap-x-8 gap-y-0.5 py-2.5 sm:grid-cols-[232px_minmax(0,1fr)]';
const TERM = 'text-label text-fg-3';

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
          <dl className="m-0 divide-y divide-rule-1 border-y border-rule-1">
            {deal.brand ? (
              <div className={ROW}>
                <dt className={TERM}>{copy.contract.brand}</dt>
                <dd className="m-0">
                  {deal.brand.name}, {deal.brand.contact}
                </dd>
              </div>
            ) : null}
            <div className={ROW}>
              <dt className={TERM}>{copy.contract.creator}</dt>
              <dd className="m-0">{line.viaManager !== null ? copy.contract.viaFor(line.viaManager, line.creator.name) : line.creator.name}</dd>
            </div>
            <div className={ROW}>
              <dt className={TERM}>{copy.contract.deliverable}</dt>
              <dd className="m-0">{deliverableLabel(line.deliverable.type, line.deliverable.qty)}</dd>
            </div>
            <div className={ROW}>
              <dt className={TERM}>{copy.contract.due}</dt>
              <dd className="m-0">{formatDate(line.dueDate)}</dd>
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
            <p className="m-0 mt-4 text-fg-3">{copy.contract.invoicedBy(line.viaManager)}</p>
          ) : null}
        </Paper>
      ) : null}
    </Dialog>
  );
}
