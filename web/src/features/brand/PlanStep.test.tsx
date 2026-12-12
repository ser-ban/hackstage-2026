import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type ContentPlan } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { contentPlanKey } from '@/lib';
import { PlanNextStep, PlanStep } from './PlanStep';

const tavo = OfferSchema.parse(tavoFixture);

/** Only what the row reads of a plan: the state of its preview. */
const planWith = (preview: Partial<ContentPlan['preview']>) => ({ offerId: tavo.id, preview: { status: 'none', released: false, ...preview } }) as unknown as ContentPlan;

function row(offer: typeof tavo, plan?: ContentPlan): string {
  const client = new QueryClient();
  if (plan) client.setQueryData(contentPlanKey(offer.id, 'brand'), plan);
  return renderToString(
    <QueryClientProvider client={client}>
      <StaticRouter location="/">
        <PlanStep offer={offer} />
      </StaticRouter>
    </QueryClientProvider>,
  );
}

const head = (shared: boolean) =>
  renderToString(
    <StaticRouter location="/">
      <PlanNextStep offer={tavo} shared={shared} />
    </StaticRouter>,
  );

describe('PlanStep, the next step on a tracker row', () => {
  it('renders nothing until the offer is accepted', () => {
    expect(row({ ...tavo, status: 'countered', awaiting: 'brand', agreedPriceCents: null })).toBe('');
  });

  it('offers the content plan once the offer is accepted', () => {
    const html = row(tavo, planWith({ status: 'none' }));
    expect(html).toContain('See the content plan');
    expect(html).toContain('href="/deal/off_demo_tavo/content?as=brand"');
    expect(html).not.toContain('Watch the preview');
    // Before the plan has answered, the same.
    expect(row(tavo)).toContain('See the content plan');
  });

  it('keeps to the content plan while a preview is the manager\'s alone', () => {
    expect(row(tavo, planWith({ status: 'ready', released: false }))).toContain('See the content plan');
    expect(row(tavo, planWith({ status: 'rendering', released: false }))).toContain('See the content plan');
  });

  it('offers the preview once the manager has shared it', () => {
    const html = row(tavo, planWith({ status: 'ready', released: true }));
    expect(html).toContain('Watch the preview');
    expect(html).toContain('href="/deal/off_demo_tavo/content?as=brand"');
    expect(html).not.toContain('See the content plan');
  });
});

describe('PlanNextStep, the brand\'s way on from a content plan', () => {
  it('leads back to the campaign until a preview is shared', () => {
    const html = head(false);
    expect(html).toContain('Open the campaign');
    expect(html).toContain(`href="/brand/c/${tavo.campaignId}"`);
    expect(html).not.toContain('See booking summary');
  });

  it('offers the booking summary once a preview is shared, and keeps the way back', () => {
    const html = head(true);
    expect(html).toContain('See booking summary');
    expect(html).toContain(`href="/brand/c/${tavo.campaignId}/summary"`);
    expect(html).toContain('aria-label="Open the campaign"');
  });
});
