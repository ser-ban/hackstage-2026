import { useRef } from 'react';
import { TriangleAlert } from 'lucide-react';
import type { ParsedBrief, RosterItem } from '@shared/contracts';
import { PLATFORM_FEE_BPS } from '@shared/constants';
import { formatEur } from '@shared/format';
import { useCampaignStore, useCreateOffer } from '@/lib';
import { Button, Meter, Money, Sheet, Stagger } from '@/ui';
import { OfferBlock } from './OfferBlock';
import { copy } from './copy';
import { buildOfferRequest, isDueDateValid, overBudgetCents, totalsOf, type OfferBlockState } from './offer-blocks';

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
  const live = items.filter((i) => blocks[i.creator.id]);
  // While the sheet animates closed the page has already cleared its state: keep showing the last real one.
  const snap = useRef<{ items: RosterItem[]; blocks: Record<string, OfferBlockState>; label: string } | null>(null);
  const frozen = live.length === 0 && snap.current !== null;
  const shown = frozen ? snap.current!.items : live;
  const view = frozen ? snap.current!.blocks : blocks;
  const sending = shown.some((i) => view[i.creator.id].state === 'sending');
  const todo = shown.filter((i) => view[i.creator.id].state !== 'sent').length;
  const amounts = shown.map((i) => view[i.creator.id].amountCents);
  const totals = totalsOf(amounts, brief.budgetCents);
  const over = overBudgetCents(amounts, brief.budgetCents);
  const dateOk = shown.every((i) => view[i.creator.id].state === 'sent' || isDueDateValid(view[i.creator.id].dueDate));
  const label = todo > 0 ? copy.sendN(todo) : (snap.current?.label ?? copy.sendN(shown.length));
  if (!frozen && live.length > 0) snap.current = { items: live, blocks, label };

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

  const totalsTitle =
    `${copy.totalsOffers} ${formatEur(totals.subtotalCents)} + ${PLATFORM_FEE_BPS / 100}% ${copy.totalsFee} ${formatEur(totals.feeCents)}` +
    ` = ${formatEur(totals.totalCents)}` +
    (totals.budgetCents !== null ? ` ${copy.totalsOf} ${formatEur(totals.budgetCents)}` : '');

  const footer = (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        {/* Short on screen so the line fits the footer; the full wording is in the title (REQ-lead-22g). */}
        <p className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 text-label text-fg-3" title={totalsTitle}>
          <span>{copy.totalsOffers}</span>
          <Money cents={totals.subtotalCents} size="md" />
          <span>+ {copy.totalsFeeShort}</span>
          <Money cents={totals.feeCents} size="md" />
          <span>=</span>
          <Money cents={totals.totalCents} size="lg" tone="gold" countUp />
          {totals.budgetCents !== null ? (
            <>
              <span>{copy.totalsOf}</span>
              <Money cents={totals.budgetCents} size="md" />
            </>
          ) : null}
        </p>
        <Button size="lg" onClick={() => void send()} disabled={sending || todo === 0 || !dateOk} loading={sending} className="ml-auto">
          {sending ? copy.sending : label}
        </Button>
      </div>
      {totals.budgetCents !== null ? (
        <Meter label={copy.budgetPrefix} value={totals.totalCents} max={totals.budgetCents} tone="money" valueText={totalsTitle} />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="m-0 text-[12px] font-[420] leading-4 text-fg-3">{copy.footnote}</p>
        {over !== null ? (
          <p role="status" className="rise m-0 flex items-center gap-1.5 text-label text-state-no">
            <TriangleAlert aria-hidden="true" size={14} className="shrink-0" />
            <Money cents={over} size="sm" className="![color:inherit]" />
            <span>{copy.overBudget}</span>
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !sending && onOpenChange(o)} title={copy.drawerTitle} width="lg" footer={footer}>
      <Stagger className="flex flex-col gap-3">
        {shown.map((item) => (
          <OfferBlock key={item.creator.id} item={item} block={view[item.creator.id]} onChange={(next) => onBlock(item.creator.id, next)} />
        ))}
      </Stagger>
    </Sheet>
  );
}
