import { useRef } from 'react';
import type { ParsedBrief, RosterItem } from '@shared/contracts';
import { PLATFORM_FEE_BPS } from '@shared/constants';
import { useCampaignStore, useCreateOffer } from '@/lib';
import { Button, Money, Sheet } from '@/ui';
import { OfferBlock } from './OfferBlock';
import { copy } from './copy';
import { buildOfferRequest, totalsOf, type OfferBlockState } from './offer-blocks';

export interface OfferDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: RosterItem[];
  blocks: Record<string, OfferBlockState>;
  onBlock: (creatorId: string, next: OfferBlockState) => void;
  campaignId: string;
  brief: ParsedBrief;
  briefText: string;
  /** Called with the creator ids whose offer was created, as each one succeeds. */
  onSent: (creatorId: string) => void;
  /** Every block is sent: the page closes the drawer and clears selection and block state. */
  onAllSent: () => void;
}

/** A3: one block per ticked profile, a totals line, and a sequential, idempotent send. */
export function OfferDrawer({ open, onOpenChange, items, blocks, onBlock, campaignId, brief, briefText, onSent, onAllSent }: OfferDrawerProps) {
  const create = useCreateOffer();
  const running = useRef(false);
  const shown = items.filter((i) => blocks[i.creator.id]);
  const sending = shown.some((i) => blocks[i.creator.id].state === 'sending');
  const todo = shown.filter((i) => blocks[i.creator.id].state !== 'sent').length;
  const totals = totalsOf(shown.map((i) => blocks[i.creator.id].amountCents), brief.budgetCents);
  const dateOk = shown.every((i) => blocks[i.creator.id].dueDate !== '');

  const send = async () => {
    if (running.current) return;
    running.current = true;
    let failed = false;
    try {
      for (const item of shown) {
        const block = blocks[item.creator.id];
        if (block.state === 'sent') continue;
        onBlock(item.creator.id, { ...block, state: 'sending' });
        try {
          await create.mutateAsync(buildOfferRequest({ block, item, campaignId, brief, briefText }));
          useCampaignStore.getState().addSentOffer(block.id);
          onBlock(item.creator.id, { ...block, state: 'sent' });
          onSent(item.creator.id);
        } catch {
          failed = true;
          onBlock(item.creator.id, { ...block, state: 'failed' });
        }
      }
    } finally {
      running.current = false;
    }
    if (!failed) onAllSent();
  };

  const footer = (
    <div className="flex flex-col gap-3">
      <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-body-lg text-fg-2">
        <span>{copy.totalsOffers}</span>
        <Money cents={totals.subtotalCents} size="md" />
        <span>+ {PLATFORM_FEE_BPS / 100}% {copy.totalsFee}</span>
        <Money cents={totals.feeCents} size="md" />
        <span>=</span>
        <Money cents={totals.totalCents} size="md" tone="gold" />
        {totals.budgetCents !== null ? (
          <>
            <span>{copy.totalsOf}</span>
            <Money cents={totals.budgetCents} size="md" />
          </>
        ) : null}
      </p>
      <Button size="lg" onClick={() => void send()} disabled={sending || todo === 0 || !dateOk} loading={sending}>
        {sending ? copy.sending : copy.sendN(todo)}
      </Button>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !sending && onOpenChange(o)} title={copy.drawerTitle} width="lg" footer={footer}>
      <div className="flex flex-col gap-4">
        {shown.map((item) => (
          <OfferBlock key={item.creator.id} item={item} block={blocks[item.creator.id]} onChange={(next) => onBlock(item.creator.id, next)} />
        ))}
      </div>
    </Sheet>
  );
}
