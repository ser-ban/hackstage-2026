import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { OfferRow } from './OfferRow';

const offer = OfferSchema.parse(tavoFixture);

function render(): string {
  return renderToString(
    <StaticRouter location="/inbox">
      <ul>
        <OfferRow offer={offer} />
      </ul>
    </StaticRouter>,
  ).replace(/<!-- -->/g, '');
}

describe('OfferRow', () => {
  it('links to the offer and carries the time since it was sent as the link title', () => {
    const html = render();
    const link = /<a\b[^>]*>/.exec(html)?.[0] ?? '';
    expect(link).toContain('href="/inbox/o/off_demo_tavo"');
    expect(link).toMatch(/title="(just now|\d+ (min|h|d) ago)"/);
  });

  it('shows the name, the brand, the deliverable and the amount, with no reason line', () => {
    const html = render();
    expect(html).toContain('TAVO');
    expect(html).toContain('ZMEU Energy');
    expect(html).toContain('1 TikTok video');
    expect(html).toContain('€4,000');
    expect(html).not.toContain(offer.fit.reason);
  });
});
