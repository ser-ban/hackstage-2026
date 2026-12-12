import type { RosterItem } from '@shared/contracts';
import { PRICE_MAX_CENTS, PRICE_MIN_CENTS, PRICE_STEP_CENTS, QTY_MAX, QTY_MIN } from '@shared/constants';
import { deliverableLabel } from '@shared/format';
import { AnchorLabel, Avatar, Money, Stepper, Surface, TextArea } from '@/ui';
import { copy } from './copy';
import { anchorAt, isDueDateValid, localIsoDate, withAmount, withQty, type OfferBlockState } from './offer-blocks';

// The stepper's hint sits beside it, and its anchor track is not drawn.
const HINT_BESIDE = '!flex-row !flex-wrap !items-center !gap-3 [&>div[aria-hidden]]:hidden';

export interface OfferBlockProps {
  item: RosterItem;
  block: OfferBlockState;
  onChange: (next: OfferBlockState) => void;
}

/** One ticked profile in the drawer. */
export function OfferBlock({ item, block, onChange }: OfferBlockProps) {
  const c = item.creator;
  const anchor = anchorAt(item, block.qty);
  const locked = block.state === 'sending' || block.state === 'sent';
  const dateOk = block.state === 'sent' || isDueDateValid(block.dueDate);
  const tomorrow = localIsoDate(new Date(), 1);
  return (
    <Surface level={1} padding="md" className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar id={c.id} name={c.name} size="md" ring="example" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-h3 text-fg-1">{copy.offerTo(c.name)}</span>
          <span className="truncate text-body text-fg-3">{copy.goesTo(c.manager?.name ?? c.name)}</span>
        </div>
        {block.state !== 'idle' ? (
          <span className="ml-auto whitespace-nowrap text-body text-fg-1" role="status">
            {block.state === 'sending' ? copy.sending : block.state === 'sent' ? copy.sent : copy.notSent}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <span className="text-body-lg text-fg-1">{deliverableLabel(item.deliverable.type, block.qty)}</span>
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

      <label className="flex flex-col gap-2 text-label text-fg-3">
        {copy.dueDate}
        <input
          type="date"
          required
          min={tomorrow}
          value={block.dueDate}
          disabled={locked}
          onChange={(e) => onChange({ ...block, dueDate: e.target.value })}
          className="h-11 w-fit rounded-sm border border-rule-2 bg-surface-3 px-3 text-body text-fg-1"
        />
        {dateOk ? null : (
          <span role="alert" className="text-body text-fg-1">
            {copy.dateError}
          </span>
        )}
      </label>

      <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
        <Stepper
          label={copy.yourOffer}
          value={block.amountCents}
          step={PRICE_STEP_CENTS}
          min={PRICE_MIN_CENTS}
          max={PRICE_MAX_CENTS}
          anchorCents={anchor.anchorCents}
          className={HINT_BESIDE}
          disabled={locked}
          onChange={(a) => onChange(withAmount(block, a))}
        />
        <div className="flex flex-col gap-1">
          {item.anchorKind === 'rate_card' ? (
            <>
              <AnchorLabel kind="rate_card" />
              <Money cents={anchor.anchorCents} size="md" />
            </>
          ) : (
            <>
              <span className="flex flex-wrap items-baseline gap-x-2">
                <Money cents={anchor.estimate.lowCents} size="md" />
                <span className="text-body text-fg-3">{copy.rangeTo}</span>
                <Money cents={anchor.estimate.highCents} size="md" />
              </span>
              <AnchorLabel kind="estimate" />
            </>
          )}
        </div>
      </div>

      <TextArea
        label={copy.messageLabel}
        value={block.message}
        onChange={(message) => onChange({ ...block, message })}
        maxLength={500}
        rows={2}
        disabled={locked}
      />
    </Surface>
  );
}
