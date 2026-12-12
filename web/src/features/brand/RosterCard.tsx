import type { CSSProperties, MouseEvent } from 'react';
import type { Offer, RosterItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { cn } from '@/lib/cn';
import { AiMark, AnchorLabel, AuthorityRing, Avatar, EvidenceChips, FitTag, FlyIn, LightCard, Meter, Money, PlatformIcon, StatusPill } from '@/ui';
import { copy } from './copy';

export interface RosterCardProps {
  item: RosterItem;
  origin?: { x: number; y: number; size: number };
  /** Position in the list, for the entrance stagger (capped at 8). */
  index: number;
  selected: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  /** This creator's offer in the campaign, once the poll returns it. */
  offer?: Offer;
  /** An offer was just sent and the poll has not returned it yet. */
  justSent?: boolean;
  /** The price, with the platform fee, is within what is left of the budget. Decided by the page. */
  inBudget?: boolean;
  /** The offer tray is floating over the foot of the window: a focused checkbox scrolls clear of it. */
  underTray?: boolean;
}

/** Evidence chips wrap inside a card instead of cutting their quotation. */
export const WRAP_CHIPS =
  '[&>span]:h-auto [&>span]:min-h-6 [&>span]:whitespace-normal [&>span]:py-[3px] [&_.truncate]:overflow-visible [&_.truncate]:whitespace-normal [&_.truncate]:text-clip';

/** How far the fit meter is filled. The word beside it is what is read; the bar only repeats it. */
export const FIT_FILL = { strong: 0.86, partial: 0.55, loose: 0.26 } as const;
export const FIT_WORD = { strong: 'Strong', partial: 'Partial', loose: 'Loose' } as const;
/** Beside a Meter the tag shows its word only: the bar is the meter. */
export const FIT_WORD_ONLY = 'shrink-0 [&>span[aria-hidden]]:hidden';

/** The body of a card settles after its avatar has left the Field: one step per card, eight at most. */
export const bodyStep = (index: number) => ({ '--i': Math.min(index, 7) }) as CSSProperties;

/** The checkbox of a card and of the profile sheet: the native input, drawn as a 16 px box. */
export const CHECKBOX =
  'peer h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-[5px] bg-tint-1 shadow-[inset_0_0_0_1px_var(--rule-3)] transition-[background-color,box-shadow] duration-press ease-stage hover:bg-tint-3 checked:bg-match checked:shadow-[inset_0_0_0_1px_var(--match),inset_0_1px_0_rgba(255,255,255,0.25)]';

export function Tick() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-on-accent [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-quick ease-stage peer-checked:[stroke-dashoffset:0] motion-reduce:transition-none">
      <path pathLength={1} d="M4 8.4l2.6 2.6L12 5.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A click anywhere on a card that is not on one of its own controls opens the profile, like the
 * name button does. Keyboard and assistive technology use the name button. A text selection is left alone.
 */
export function openFromCard(open: () => void) {
  return (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, label')) return;
    if (window.getSelection()?.isCollapsed === false) return;
    open();
  };
}

/** One shortlist item from the roster lane. The whole card opens the profile; the checkbox adds it to the offer. */
export function RosterCard({ item, origin, index, selected, onToggle, onOpen, offer, justSent = false, inBudget = false, underTray = false }: RosterCardProps) {
  const c = item.creator;
  const sent = offer !== undefined || justSent;
  // An independent answers for themselves: the pill says "the creator", not "the manager".
  const counterpart = c.manager ? 'manager' : 'creator';
  // With the tray open, a control that takes focus near the foot of the window scrolls clear of it.
  const clear = underTray ? 'scroll-mb-28' : undefined;
  return (
    <LightCard padding="none" selected={selected} onClick={openFromCard(() => onOpen(c.id))} className="group flex h-full flex-col">
      <div className="flex items-start gap-3 px-4 pt-4">
        <FlyIn origin={origin} delayMs={Math.min(index, 7) * 40}>
          <Avatar id={c.id} name={c.name} size="md" ring="example" />
        </FlyIn>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {/* The checkbox shares the name's line only: the handle and the niche below it have the full width. */}
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className={cn(clear, 'min-w-0 cursor-pointer break-words rounded-[4px] border-0 bg-transparent p-0 text-left text-h3 text-fg-1 decoration-rule-3 underline-offset-[3px] hover:underline')}
            >
              {c.name}
            </button>
            {/* Once sent, the status pill takes the place of the checkbox in the card's foot. */}
            {sent ? null : (
              <label className="hit-44 relative z-[1] -my-1 -mr-1.5 flex h-7 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] px-1.5 text-label text-fg-2 transition-colors duration-press ease-stage hover:text-fg-1 has-[:checked]:text-match-fg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus">
                <span className="relative inline-flex">
                  <input type="checkbox" checked={selected} onChange={() => onToggle(c.id)} className={cn(CHECKBOX, clear, 'outline-none')} />
                  <Tick />
                </span>
                {copy.addToOffer}
              </label>
            )}
          </div>
          {/* Authority sits beside the handle and the follower count, so the two numbers are read together. */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex min-w-0 items-start gap-1.5 text-label text-fg-2">
                <PlatformIcon platform={c.platform} size={16} className="mt-px shrink-0" />
                {/* A long handle wraps to a second line instead of being cut (REQ-lead-22e); a short one is never broken. */}
                <span className="min-w-0 [overflow-wrap:anywhere]">@{c.handle}</span>
              </span>
              <span className="text-label text-fg-3">
                {c.niches[0]} · {compactFollowers(c.followers)}
              </span>
            </div>
            <AuthorityRing value={c.authority} caption="under" hint={copy.authorityLine} className="mt-2.5" />
          </div>
        </div>
      </div>

      <div className={cn('flex flex-1 flex-col gap-2.5 px-4 pb-4 pt-3.5', origin ? 'settle-item' : null)} style={origin ? bodyStep(index) : undefined}>
        <div className="flex items-center gap-3">
          <FitTag level={item.fitLevel} className={FIT_WORD_ONLY} />
          <Meter label={copy.fit} value={FIT_FILL[item.fitLevel]} tone={item.fitLevel === 'strong' ? 'match' : 'neutral'} valueText={FIT_WORD[item.fitLevel]} />
        </div>
        <p className="m-0 text-body text-fg-1">
          <AiMark source={item.reasonSource}>{item.reason}</AiMark>
        </p>
        {item.caveat ? <p className="m-0 text-label text-fg-3">{item.caveat}</p> : null}
        <EvidenceChips evidence={item.evidence} max={2} className={WRAP_CHIPS} />
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 rounded-b-md border-t border-rule-1 bg-tint-1 px-4 py-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          {item.anchorKind === 'rate_card' ? (
            <>
              <AnchorLabel kind="rate_card" short className="text-[12px] leading-4" />
              <span className="flex flex-wrap items-baseline gap-x-2">
                <Money cents={item.anchorCents} size="md" />
                {inBudget && !sent ? <span className="text-[12px] font-[480] leading-4 text-fg-3">{copy.inBudget}</span> : null}
              </span>
            </>
          ) : (
            <>
              <AnchorLabel kind="estimate" short className="text-[12px] leading-4" />
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <Money cents={item.estimate.lowCents} size="md" />
                <span className="text-label text-fg-3">{copy.rangeTo}</span>
                <Money cents={item.estimate.highCents} size="md" />
                {inBudget && !sent ? <span className="pl-0.5 text-[12px] font-[480] leading-4 text-fg-3">{copy.inBudget}</span> : null}
              </span>
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-col items-end gap-0.5 text-right">
          {offer ? (
            <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" size="sm" counterpart={counterpart} className="mb-0.5" />
          ) : justSent ? (
            <StatusPill status="sent" awaiting="manager" viewer="brand" size="sm" counterpart={counterpart} className="mb-0.5" />
          ) : null}
          <span className="text-[12px] font-[480] leading-4 text-fg-2">{c.manager ? copy.managedBy(c.manager.name) : copy.independent}</span>
          <span className="text-[12px] font-[420] leading-4 text-fg-3">{copy.example}</span>
        </div>
      </div>
    </LightCard>
  );
}
