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

/** The number on the table against the profile's anchor, in one sentence. Plain ink, never gold. */
export function PriceCheck({ offer, className }: PriceCheckProps) {
  const check = priceVerdict(offer.currentPriceCents, offer.anchorCents);
  const sentence = copy.priceCheck[check.verdict][offer.anchorKind];
  const amount = (cents: number) => <Money cents={cents} size="sm" className="text-[length:inherit]" />;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <p className="m-0 text-body-lg text-fg-1">
        {fill(sentence, {
          diff: amount(Math.abs(check.diffCents)),
          anchor: amount(offer.anchorCents),
          suggested: amount(check.suggestedCounterCents ?? offer.anchorCents),
        })}
      </p>
      {offer.anchorKind === 'estimate' ? <AnchorLabel kind="estimate" /> : null}
    </div>
  );
}
