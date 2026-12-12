import { useState } from 'react';
import { DEAL_DISCLAIMER } from '@shared/constants';
import type { Offer } from '@shared/contracts';
import { dealLine } from '@shared/money';
import { Button, Dialog } from '@/ui';
import { ContractPaper } from '../deal/papers';
import { PrintButton } from '../deal/PrintButton';
import { copy } from './copy';

/**
 * The paperwork of an accepted offer, for the manager: the same contract template the brand opens
 * from its booking summary. The line is built by shared/money from the offer; nothing is computed here.
 */
export function OfferContract({ offer, className }: { offer: Offer; className?: string }) {
  const [open, setOpen] = useState(false);
  if (offer.status !== 'accepted') return null;
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className={className}>
        {copy.previewContract}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title={copy.previewContract} size="md" footer={<PrintButton />}>
        <ContractPaper brand={offer.brand} line={dealLine(offer)} disclaimer={DEAL_DISCLAIMER} campaign={offer.brief.title} />
      </Dialog>
    </>
  );
}
