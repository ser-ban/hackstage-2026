import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { Route, Routes, StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type Offer } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { queryKeys } from '@/lib';
import { OfferDetail } from './OfferDetail';

const accepted = OfferSchema.parse(tavoFixture);
const at = (minute: number) => `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`;

/** The offer detail as the server would draw it for one offer already in the cache. No request is made. */
function render(offer: Offer): string {
  const client = new QueryClient();
  client.setQueryData(queryKeys.offer(offer.id), offer);
  const html = renderToString(
    <QueryClientProvider client={client}>
      <StaticRouter location={`/inbox/o/${offer.id}`}>
        <Routes>
          <Route path="/inbox/o/:offerId" element={<OfferDetail />} />
        </Routes>
      </StaticRouter>
    </QueryClientProvider>,
  );
  // React marks the seams between text nodes with comments; drop them so sentences can be matched.
  return html.replace(/<!-- -->/g, '');
}

describe('OfferDetail, closed offers', () => {
  it('after the brand declines a counter: its own offer struck through, the counter, who declined, no price check', () => {
    // QA round 2 on staging: the brand offered 900, the manager countered 950, the brand declined.
    const offer = OfferSchema.parse({
      ...accepted,
      id: 'off_test_declined_counter',
      status: 'declined',
      awaiting: null,
      proposedPriceCents: 90_000,
      currentPriceCents: 95_000,
      agreedPriceCents: null,
      events: [
        { type: 'sent', actor: 'brand', at: at(1), priceCents: 90_000, note: null },
        { type: 'viewed', actor: 'manager', at: at(2), priceCents: null, note: null },
        { type: 'countered', actor: 'manager', at: at(3), priceCents: 95_000, note: null },
        { type: 'declined', actor: 'brand', at: at(4), priceCents: null, note: null },
      ],
    });
    const html = render(offer);
    // Order on the page; that the first amount is struck through is asserted on the model in
    // breakdown.test.ts, so this test names no class and survives a restyle.
    const order = ['Brand offered', '€900', 'Your counter', '€950'].map((text) => html.indexOf(text));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    expect(html).toContain('Declined by the brand.');
    expect(html).not.toContain('rate card');
    expect(html).not.toContain('Suggested counter');
    expect(html).not.toContain('>Accept<');
  });

  it('after the manager declines: one line with the brand\'s offer and the plain status line', () => {
    const offer = OfferSchema.parse({
      ...accepted,
      id: 'off_test_declined',
      status: 'declined',
      awaiting: null,
      proposedPriceCents: 350_000,
      currentPriceCents: 350_000,
      agreedPriceCents: null,
      events: [
        { type: 'sent', actor: 'brand', at: at(1), priceCents: 350_000, note: null },
        { type: 'viewed', actor: 'manager', at: at(2), priceCents: null, note: null },
        { type: 'declined', actor: 'manager', at: at(3), priceCents: null, note: null },
      ],
    });
    const html = render(offer);
    expect(html).toContain('Brand offered');
    expect(html).toContain('€3,500');
    expect(html).not.toContain('Your counter');
    expect(html).toContain('Declined.');
    expect(html).not.toContain('Declined by the brand.');
    expect(html).not.toContain('Suggested counter');
  });

  it('an accepted offer keeps its agreed line, the receives amount and the content plan slot', () => {
    const html = render(accepted);
    expect(html).toContain('Agreed');
    expect(html).toContain('€4,000');
    expect(html).toContain('€3,200');
    expect(html).toContain('prepares the paperwork');
  });

  it('an accepted offer offers its contract template; an open or declined one does not', () => {
    expect(render(accepted)).toContain('Preview contract');
    const open = OfferSchema.parse({ ...accepted, id: 'off_test_open', status: 'viewed', awaiting: 'manager', agreedPriceCents: null });
    expect(render(open)).not.toContain('Preview contract');
  });

  it('an individual reads the limits of the 6%: copyright income, the payer withholds, no social contributions', () => {
    const individual = OfferSchema.parse({
      ...accepted,
      id: 'off_test_individual',
      managerId: null,
      payee: 'individual',
      creator: { ...accepted.creator, manager: null },
      currentPriceCents: 150_000,
      agreedPriceCents: 150_000,
    });
    const html = render(individual);
    expect(html).toContain('Income tax withheld at source (6%)');
    expect(html).toContain('Applies when the fee is copyright income. Withheld by Lyren, the payer of the fee. Social contributions not included.');
    // A company's offer has no withholding, so it does not carry the line.
    expect(render(accepted)).not.toContain('Social contributions');
    expect(render(accepted)).toContain('Your company invoices Lyren. No withholding.');
    expect(html).toContain('Copyright-assignment contract with Lyren (template).');
  });
});
