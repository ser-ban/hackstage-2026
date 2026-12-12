import type { Actor, Offer, OfferEvent, Payee } from '@shared/contracts';
import { offerBreakdown } from '@shared/money';

/** The amount lines above the deduction, in the order of docs/02-product.md B1 ("First line and basis by status"). */
export type AmountLineKind = 'brand_offers' | 'brand_offered' | 'your_counter' | 'agreed';

export interface AmountLine {
  kind: AmountLineKind;
  cents: number;
  /** A superseded amount after a counter. */
  strike: boolean;
}

export interface BreakdownModel {
  amounts: AmountLine[];
  /** The one deduction: the manager's commission (company) or the tax withheld at source (individual). */
  deduction: { kind: 'commission' | 'tax'; cents: number };
  /** What the talent receives. */
  netCents: number;
  /** The amount the deduction and the net are computed on. */
  basisCents: number;
  payee: Payee;
  /** A declined offer: every amount is muted, nothing is gold. */
  muted: boolean;
}

type OfferEvents = { events: readonly Pick<OfferEvent, 'type' | 'actor'>[] };

type BreakdownOffer = Pick<Offer, 'status' | 'payee' | 'proposedPriceCents' | 'currentPriceCents' | 'agreedPriceCents'> & OfferEvents;

/** True once the manager has countered: the number on the table is then the manager's, not the brand's. */
export function wasCountered(offer: OfferEvents): boolean {
  return offer.events.some((event) => event.type === 'countered');
}

/** Who closed a declined offer: the manager (a plain decline) or the brand (a declined counter). Null while it is not declined. */
export function declinedBy(offer: OfferEvents): Actor | null {
  for (let i = offer.events.length - 1; i >= 0; i -= 1) {
    if (offer.events[i].type === 'declined') return offer.events[i].actor;
  }
  return null;
}

/**
 * The money breakdown the manager sees. `draftCents` is the counter being typed (only while the
 * counter field is open on a `sent` or `viewed` offer); the breakdown is then computed on it.
 * All arithmetic is `offerBreakdown` from shared/money.
 */
export function breakdownModel(offer: BreakdownOffer, draftCents: number | null = null): BreakdownModel {
  let amounts: AmountLine[];
  let basisCents: number;

  switch (offer.status) {
    case 'sent':
    case 'viewed':
      amounts = [{ kind: 'brand_offers', cents: offer.currentPriceCents, strike: false }];
      basisCents = offer.currentPriceCents;
      if (draftCents !== null) {
        amounts.push({ kind: 'your_counter', cents: draftCents, strike: false });
        basisCents = draftCents;
      }
      break;
    case 'countered':
      amounts = [
        { kind: 'brand_offered', cents: offer.proposedPriceCents, strike: true },
        { kind: 'your_counter', cents: offer.currentPriceCents, strike: false },
      ];
      basisCents = offer.currentPriceCents;
      break;
    case 'accepted':
      basisCents = offer.agreedPriceCents ?? offer.currentPriceCents;
      amounts = [{ kind: 'agreed', cents: basisCents, strike: false }];
      break;
    case 'declined':
      // After a counter the current price is the manager's number; the brand's own offer was the first one.
      amounts = wasCountered(offer)
        ? [
            { kind: 'brand_offered', cents: offer.proposedPriceCents, strike: true },
            { kind: 'your_counter', cents: offer.currentPriceCents, strike: false },
          ]
        : [{ kind: 'brand_offered', cents: offer.currentPriceCents, strike: false }];
      basisCents = offer.currentPriceCents;
      break;
  }

  const parts = offerBreakdown(basisCents, offer.payee);
  return {
    amounts,
    deduction:
      parts.commissionCents !== null
        ? { kind: 'commission', cents: parts.commissionCents }
        : { kind: 'tax', cents: parts.withheldCents },
    netCents: parts.netCents,
    basisCents,
    payee: offer.payee,
    muted: offer.status === 'declined',
  };
}
