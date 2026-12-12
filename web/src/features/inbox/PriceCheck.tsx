import { Fragment } from 'react';
import { ArrowDownRight, ArrowUpRight, Equal } from 'lucide-react';
import type { Offer } from '@shared/contracts';
import { priceVerdict } from '@shared/pricing';
import { cn } from '@/lib';
import { AnchorLabel, Money } from '@/ui';
import { copy } from './copy';
import { fill } from './fill';

export interface PriceCheckProps {
  offer: Pick<Offer, 'currentPriceCents' | 'anchorCents' | 'anchorKind'>;
  className?: string;
}

const glyphs = { below: ArrowDownRight, meets: Equal, above: ArrowUpRight } as const;

/**
 * The number on the table against the profile's anchor, as a callout under the breakdown: the
 * verdict on the first line, the suggested counter (when there is one) on its own. Plain ink, never gold.
 * In the 296 px column the glyph gives its room to the sentence, so the verdict stays on one line.
 */
export function PriceCheck({ offer, className }: PriceCheckProps) {
  const check = priceVerdict(offer.currentPriceCents, offer.anchorCents);
  const sentence = copy.priceCheck[check.verdict][offer.anchorKind];
  const amount = (cents: number) => <Money cents={cents} size="sm" className="text-fg-1" />;
  const slots = {
    diff: amount(Math.abs(check.diffCents)),
    anchor: amount(offer.anchorCents),
    suggested: amount(check.suggestedCounterCents ?? offer.anchorCents),
  };
  // One copy string, shown a sentence to a line.
  const [verdict, ...rest] = sentence.split(/(?<=\.)\s+/);
  const Glyph = glyphs[check.verdict];

  return (
    <div className={cn('flex items-start gap-2 rounded-md bg-tint-1 px-3 py-2.5 lg:px-2.5 min-[1100px]:px-3 [@media(max-height:640px)]:py-1.5 shadow-[inset_0_0_0_1px_var(--rule-1),inset_0_1px_0_rgba(255,255,255,0.03)]', className)}>
      <Glyph aria-hidden="true" size={14} strokeWidth={2} className="mt-[2px] shrink-0 text-fg-3 lg:hidden min-[1100px]:block" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="m-0 text-label text-fg-1">
          <span className="block">{fill(verdict, slots)}</span>
          {rest.map((line) => (
            <Fragment key={line}>
              {' '}
              <span className="block text-fg-2">{fill(line, slots)}</span>
            </Fragment>
          ))}
        </p>
        {offer.anchorKind === 'estimate' ? <AnchorLabel kind="estimate" className="text-[12px] leading-4 [text-wrap:balance]" /> : null}
      </div>
    </div>
  );
}
