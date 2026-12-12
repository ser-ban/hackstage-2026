import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type Offer } from '@shared/contracts';
import { tavoOffer } from '@shared/fixtures.test-data';
import { TrackerRow } from './TrackerRow';

const accepted = OfferSchema.parse(tavoOffer);
const at = (minute: number) => `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`;
const render = (offer: Offer) =>
  renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <StaticRouter location="/brand/c/cmp_test">
        <ul>
          <TrackerRow offer={offer} pending={false} onAction={() => {}} />
        </ul>
      </StaticRouter>
    </QueryClientProvider>,
  ).replace(/<!-- -->/g, '');

describe('TrackerRow, a counter', () => {
  const countered = OfferSchema.parse({
    ...accepted,
    id: 'off_test_row_countered',
    status: 'countered',
    awaiting: 'brand',
    proposedPriceCents: 350_000,
    currentPriceCents: 400_000,
    agreedPriceCents: null,
    events: [
      { type: 'sent', actor: 'brand', at: at(1), priceCents: 350_000, note: null },
      { type: 'countered', actor: 'manager', at: at(2), priceCents: 400_000, note: null },
    ],
  });

  it('open: the counter line with the brand\'s offer and the two buttons', () => {
    const html = render(countered);
    expect(html).toContain('countered:');
    expect(html).toContain('€3,500');
    expect(html).toContain('>Decline<');
  });

  it('declined by the brand: the line stays, the buttons go', () => {
    const declined = OfferSchema.parse({
      ...countered,
      id: 'off_test_row_declined',
      status: 'declined',
      awaiting: null,
      events: [...countered.events, { type: 'declined', actor: 'brand', at: at(3), priceCents: null, note: null }],
    });
    const html = render(declined);
    expect(html).toContain('countered:');
    expect(html).toContain('€3,500');
    expect(html).toContain('€4,000');
    expect(html).not.toContain('>Decline<');
    expect(html).not.toContain('Accept');
  });

  it('declined with no counter: one amount and no counter line', () => {
    const declined = OfferSchema.parse({
      ...countered,
      id: 'off_test_row_plain',
      status: 'declined',
      awaiting: null,
      currentPriceCents: 350_000,
      events: [countered.events[0], { type: 'declined', actor: 'manager', at: at(3), priceCents: null, note: null }],
    });
    expect(render(declined)).not.toContain('countered:');
  });
});
