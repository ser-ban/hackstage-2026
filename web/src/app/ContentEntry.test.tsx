import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type OffersResponse } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { queryKeys } from '@/lib';
import { ContentEntry, contentPlanPath } from './ContentEntry';

const tavoOffer = OfferSchema.parse(tavoFixture);

function render(offers: OffersResponse['offers'], offerId: string, viewer: 'brand' | 'manager'): string {
  const client = new QueryClient();
  client.setQueryData(queryKeys.offers({}), { offers, version: 1, bootId: 'test' } satisfies OffersResponse);
  return renderToString(
    <QueryClientProvider client={client}>
      <StaticRouter location="/">
        <ContentEntry offerId={offerId} viewer={viewer} />
      </StaticRouter>
    </QueryClientProvider>,
  );
}

describe('ContentEntry', () => {
  it('links an accepted offer to its content plan, for the viewer', () => {
    expect(tavoOffer.status).toBe('accepted');
    const html = render([tavoOffer], tavoOffer.id, 'manager');
    expect(html).toContain('Content plan');
    expect(html).toContain('href="/deal/off_demo_tavo/content?as=manager"');
    expect(render([tavoOffer], tavoOffer.id, 'brand')).toContain('href="/deal/off_demo_tavo/content?as=brand"');
    expect(contentPlanPath('off_demo_tavo', 'brand')).toBe('/deal/off_demo_tavo/content?as=brand');
  });

  it('renders nothing unless the offer is accepted', () => {
    expect(render([{ ...tavoOffer, status: 'countered', awaiting: 'brand', agreedPriceCents: null }], tavoOffer.id, 'brand')).toBe('');
    expect(render([], tavoOffer.id, 'brand')).toBe('');
    expect(render([tavoOffer], 'off_other', 'manager')).toBe('');
  });
});
