import type { RosterItem } from '@shared/contracts';
import { PRICE_MAX_CENTS, PRICE_MIN_CENTS, PRICE_STEP_CENTS, QTY_MAX, QTY_MIN } from '@shared/constants';
import { deliverableLabel } from '@shared/format';
import { AnchorLabel, Avatar, Money, Sheen, SignTick, Stepper, Surface, TextArea } from '@/ui';
import { copy } from './copy';
import { anchorAt, isDueDateValid, localIsoDate, withAmount, withQty, type OfferBlockState } from './offer-blocks';

// The stepper's anchor track is not drawn here; its hint sits under the keys, at the right edge.
const STEPPER_END = '!items-end [&>div[aria-hidden]]:hidden';
const ROW = 'flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-rule-1 px-4 py-2.5';

export interface OfferBlockProps {
  item: RosterItem;
  block: OfferBlockState;
  onChange: (next: OfferBlockState) => void;
}

/** One ticked profile in the drawer: who, then the terms as rows of one panel, then the message. */
export function OfferBlock({ item, block, onChange }: OfferBlockProps) {
  const c = item.creator;
  const anchor = anchorAt(item, block.qty);
  const locked = block.state === 'sending' || block.state === 'sent';
  const dateOk = block.state === 'sent' || isDueDateValid(block.dueDate);
  const tomorrow = localIsoDate(new Date(), 1);
  return (
    <Surface level={1} padding="none" className="relative flex flex-col">
      {block.state === 'sent' ? <span aria-hidden="true" className="row-in pointer-events-none inset-0 rounded-md" style={{ position: 'absolute' }} /> : null}
      <div className="relative flex items-center gap-3 px-4 py-3">
        <Avatar id={c.id} name={c.name} size="sm" ring="example" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-h3 text-fg-1">{copy.offerTo(c.name)}</span>
          <span className="truncate text-label text-fg-3">{copy.goesTo(c.manager?.name ?? c.name)}</span>
        </div>
        {block.state !== 'idle' ? (
          <span key={block.state} className="pop ml-auto inline-flex items-center gap-1.5 whitespace-nowrap text-label" role="status">
            {block.state === 'sending' ? (
              <Sheen>{copy.sending}</Sheen>
            ) : block.state === 'sent' ? (
              <span className="inline-flex items-center gap-1.5 text-state-ok">
                <SignTick size={14} />
                {copy.sent}
              </span>
            ) : (
              <span className="text-state-no">{copy.notSent}</span>
            )}
          </span>
        ) : null}
      </div>

      <div className={ROW}>
        <span className="text-body text-fg-1">{deliverableLabel(item.deliverable.type, block.qty)}</span>
        <Stepper
          unit="count"
          label={copy.quantity}
          value={block.qty}
          min={QTY_MIN}
          max={QTY_MAX}
          disabled={locked}
          onChange={(q) => onChange(withQty(block, item, q))}
        />
      </div>

      <label className={`${ROW} text-label text-fg-3`}>
        {copy.dueDate}
        <span className="flex flex-col items-end gap-1">
          <input
            type="date"
            required
            min={tomorrow}
            value={block.dueDate}
            disabled={locked}
            aria-invalid={dateOk ? undefined : true}
            onChange={(e) => onChange({ ...block, dueDate: e.target.value })}
            className="field figure w-[156px] [color-scheme:dark]"
          />
          {dateOk ? null : (
            <span role="alert" className="rise text-label text-state-no">
              {copy.dateError}
            </span>
          )}
        </span>
      </label>

      <div className={`${ROW} !items-start py-3`}>
        <div className="flex flex-col gap-0.5">
          <span className="text-label text-fg-3">{copy.yourOffer}</span>
          {item.anchorKind === 'rate_card' ? (
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <AnchorLabel kind="rate_card" className="text-[12px] leading-4" />
              <Money cents={anchor.anchorCents} size="sm" />
            </span>
          ) : (
            <>
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <Money cents={anchor.estimate.lowCents} size="sm" />
                <span className="text-[12px] leading-4 text-fg-3">{copy.rangeTo}</span>
                <Money cents={anchor.estimate.highCents} size="sm" />
              </span>
              <AnchorLabel kind="estimate" className="max-w-[240px] text-[12px] leading-4" />
            </>
          )}
        </div>
        <Stepper
          label={copy.yourOffer}
          value={block.amountCents}
          step={PRICE_STEP_CENTS}
          min={PRICE_MIN_CENTS}
          max={PRICE_MAX_CENTS}
          anchorCents={anchor.anchorCents}
          className={STEPPER_END}
          disabled={locked}
          onChange={(a) => onChange(withAmount(block, a))}
        />
      </div>

      <div className="border-t border-rule-1 px-4 pb-3 pt-3">
        <TextArea
          label={copy.messageLabel}
          value={block.message}
          onChange={(message) => onChange({ ...block, message })}
          maxLength={500}
          rows={2}
          disabled={locked}
        />
      </div>
    </Surface>
  );
}
