import type { ReactNode } from 'react';
import type { ParsedBrief } from '@shared/contracts';
import { cn } from '@/lib/cn';
import { Chip, Money, Quote } from '@/ui';
import { copy } from './copy';

export interface BriefQuoteProps {
  text: string;
  brief: ParsedBrief | null;
  /** True while the index tab is open: no euro amount anywhere on the page. */
  hideMoney?: boolean;
  /** Two-line quote, tight gaps: for the wait, when the Field needs the room. */
  compact?: boolean;
  /** With `compact`: quote lines shown, 1 or 2. The full text stays in the title. */
  oneLine?: boolean;
  /** Sits at the right end of the chip row (the Cancel link during the wait). */
  trailing?: ReactNode;
}

function Slot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Chip size="lg">
      <span className="text-fg-3">{label}</span>{' '}
      <span className="text-fg-1">{children}</span>
    </Chip>
  );
}

/** The brief in a Quote with the parsed slots as read-only chips. Empty slots are skipped. */
export function BriefQuote({ text, brief, hideMoney = false, compact = false, oneLine = false, trailing }: BriefQuoteProps) {
  return (
    <div className={cn('flex flex-col', compact ? 'gap-3' : 'gap-4')}>
      <Quote attribution={compact ? undefined : copy.briefAttribution} className={compact ? (oneLine ? '[&>blockquote]:![-webkit-line-clamp:1]' : '[&>blockquote]:![-webkit-line-clamp:2]') : undefined}>
        {text}
      </Quote>
      {brief || trailing ? (
        <div className="flex flex-wrap items-center gap-2" aria-label={copy.parsedBrief}>
          {brief?.product ? <Slot label={copy.slotProduct}>{brief.product}</Slot> : null}
          {brief?.audience ? <Slot label={copy.slotAudience}>{brief.audience}</Slot> : null}
          {brief && brief.platforms.length > 0 ? (
            <Slot label={copy.slotPlatforms}>{brief.platforms.map((p) => copy.platformNames[p]).join(', ')}</Slot>
          ) : null}
          {brief && brief.cities.length > 0 ? <Slot label={copy.slotCities}>{brief.cities.join(', ')}</Slot> : null}
          {brief && brief.budgetCents !== null && !hideMoney ? (
            <Slot label={copy.slotBudget}>
              <Money cents={brief.budgetCents} size="sm" />
            </Slot>
          ) : null}
          {brief && brief.niches.length > 0 ? <Slot label={copy.slotNiches}>{brief.niches.join(', ')}</Slot> : null}
          {trailing ? <span className="ml-auto">{trailing}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
