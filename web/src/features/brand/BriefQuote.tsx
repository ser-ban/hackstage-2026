import type { ReactNode } from 'react';
import type { ParsedBrief } from '@shared/contracts';
import { cn } from '@/lib/cn';
import { Money, Overline, Quote, Skeleton, Stagger, Surface } from '@/ui';
import { copy } from './copy';

export interface BriefQuoteProps {
  text: string;
  brief: ParsedBrief | null;
  /** True while the index tab is open: no euro amount anywhere on the page. */
  hideMoney?: boolean;
  /** While the brief is being read: the parsed rows are skeleton lines. */
  pending?: boolean;
  /** At the right end of the header line (the Cancel control during the wait, "Edit brief" after it). */
  trailing?: ReactNode;
  /** Under the parsed rows: the receipt line. */
  footer?: ReactNode;
  className?: string;
}

function Slot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2.5">
      <dt className="w-[64px] shrink-0 text-label text-fg-3">{label}</dt>
      <dd className="m-0 min-w-0 break-words text-label text-fg-1">{children}</dd>
    </div>
  );
}

/**
 * The brief once it is sent: the brand's text as a quoted strip, then the parsed slots as read-only
 * rows. Empty slots are skipped. One panel; it is the side column from 1150 px and a strip above the
 * page below that.
 */
export function BriefQuote({ text, brief, hideMoney = false, pending = false, trailing, footer, className }: BriefQuoteProps) {
  return (
    <Surface level={1} padding="none" className={cn('flex flex-col', className)}>
      <div className="flex flex-col gap-2.5 px-4 pb-4 pt-3">
        <Overline as="div" trailing={trailing} className="min-h-7">
          {copy.briefAttribution}
        </Overline>
        <Quote className="self-stretch [&>blockquote]:![-webkit-line-clamp:2] lg:[&>blockquote]:![-webkit-line-clamp:4] xl:[&>blockquote]:![-webkit-line-clamp:6]">{text}</Quote>
      </div>
      {brief || pending ? (
        <div role="group" aria-label={copy.parsedBrief} className="flex flex-col gap-2.5 border-t border-rule-1 px-4 pb-4 pt-3.5">
          <Overline as="div">{copy.parsedBrief}</Overline>
          {brief ? (
            <Stagger as="dl" className="m-0 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
              {brief.product ? <Slot label={copy.slotProduct}>{brief.product}</Slot> : null}
              {brief.audience ? <Slot label={copy.slotAudience}>{brief.audience}</Slot> : null}
              {brief.platforms.length > 0 ? <Slot label={copy.slotPlatforms}>{brief.platforms.map((p) => copy.platformNames[p]).join(', ')}</Slot> : null}
              {brief.cities.length > 0 ? <Slot label={copy.slotCities}>{brief.cities.join(', ')}</Slot> : null}
              {brief.budgetCents !== null && !hideMoney ? (
                <Slot label={copy.slotBudget}>
                  <Money cents={brief.budgetCents} size="sm" />
                </Slot>
              ) : null}
              {brief.niches.length > 0 ? <Slot label={copy.slotNiches}>{brief.niches.join(', ')}</Slot> : null}
            </Stagger>
          ) : (
            <div aria-hidden="true" className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
              {[68, 44, 36, 76, 40, 60].map((w, i) => (
                <div key={i} className="flex h-[18px] items-center gap-3">
                  <Skeleton width={48} height={9} className="shrink-0" />
                  <span className="w-3 shrink-0" />
                  <Skeleton width={`${w}%`} height={9} />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
      {footer ? <div className="border-t border-rule-1 px-4 py-3">{footer}</div> : null}
    </Surface>
  );
}
