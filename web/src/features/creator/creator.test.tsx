import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type Offer, type OffersResponse } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { queryKeys } from '@/lib';
import { copy } from './copy';
import { chosenCreator, creatorChoices, creatorPath, engagementText, inboxOfferPath, offersOf } from './creator';
import { CreatorPage } from './CreatorPage';

const tavo = OfferSchema.parse(tavoFixture);
/** An offer for another creator, built from the fixture. */
function offer(id: string, creatorId: string, name: string, over: Partial<Offer> = {}): Offer {
  return { ...tavo, id, creator: { ...tavo.creator, id: creatorId, name, handle: creatorId.split(':')[1], manager: null }, managerId: null, payee: 'individual', ...over };
}
const ada = offer('off_ada', 'tiktok:ada.solc', 'Ada Solc');
const radu = offer('off_radu', 'tiktok:radu', 'Radu Pe Bară', { status: 'sent', awaiting: 'manager', agreedPriceCents: null });
const oana = offer('off_oana', 'instagram:oana', 'Oana Teodosiu');
const adaOld = offer('off_ada_old', 'tiktok:ada.solc', 'Ada Solc', { status: 'declined', awaiting: null, agreedPriceCents: null });
const adaNew = offer('off_ada_new', 'tiktok:ada.solc', 'Ada Solc', { status: 'viewed', awaiting: 'manager', agreedPriceCents: null });

describe('who the creator page can be for', () => {
  it('lists everyone with an offer once, creators with no manager first', () => {
    const choices = creatorChoices([tavo, radu, ada, adaOld]);
    expect(choices.map((choice) => choice.creator.name)).toEqual(['Radu Pe Bară', 'Ada Solc', 'TAVO']);
    expect(choices.map((choice) => choice.offers)).toEqual([1, 2, 1]);
    expect(choices[2].managerId).toBe('mgr_label');
    expect(creatorChoices([])).toEqual([]);
  });

  it("opens on the creator named in the address, else on the demo's creator, else on an independent with an accepted offer", () => {
    const offers = [tavo, radu, ada];
    const choices = creatorChoices(offers);
    expect(chosenCreator(choices, offers, 'tiktok:tavo')?.creator.name).toBe('TAVO');
    expect(chosenCreator(choices, offers, null)?.creator.name).toBe('Ada Solc');
    expect(chosenCreator(choices, offers, 'tiktok:nobody')?.creator.name).toBe('Ada Solc');
    // Without the demo's creator: the first independent with an accepted offer.
    expect(chosenCreator(creatorChoices([tavo, radu, oana]), [tavo, radu, oana], null)?.creator.name).toBe('Oana Teodosiu');
    // No independent has an accepted offer: the first independent; no independent at all: the first of the list.
    expect(chosenCreator(creatorChoices([tavo, radu]), [tavo, radu], null)?.creator.name).toBe('Radu Pe Bară');
    expect(chosenCreator(creatorChoices([tavo]), [tavo], null)?.creator.name).toBe('TAVO');
    expect(chosenCreator([], [], null)).toBeNull();
  });

  it("orders one creator's offers: open first, then accepted, then declined", () => {
    expect(offersOf([adaOld, ada, tavo, adaNew], 'tiktok:ada.solc').map((item) => item.id)).toEqual(['off_ada_new', 'off_ada', 'off_ada_old']);
    expect(offersOf([tavo], 'tiktok:ada.solc')).toEqual([]);
  });

  it('writes the paths and the engagement rate', () => {
    expect(creatorPath()).toBe('/creator');
    expect(creatorPath('tiktok:ada.solc')).toBe('/creator?who=tiktok%3Aada.solc');
    expect(inboxOfferPath(ada)).toBe('/inbox/o/off_ada?view=independent');
    expect(inboxOfferPath(tavo)).toBe('/inbox/o/off_demo_tavo?view=mgr_label');
    expect(engagementText(4.1)).toBe('4.1%');
    expect(engagementText(6)).toBe('6%');
  });
});

function page(offers: Offer[], location = '/creator'): string {
  const client = new QueryClient();
  client.setQueryData(queryKeys.offers({}), { offers, version: 1, bootId: 'test' } satisfies OffersResponse);
  // The page's shell reads the route matches, so it is drawn inside a data router.
  const router = createMemoryRouter([{ path: '/creator', element: <CreatorPage /> }], { initialEntries: [location] });
  return renderToString(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  ).replace(/<!-- -->/g, '');
}

describe('the creator page', () => {
  it('shows the four sections for the creator it opens on, with what they receive', () => {
    const html = page([tavo, radu, ada]);
    expect(html).toContain('>Ada Solc</h1>');
    for (const title of [copy.offers, copy.numbers, copy.consent, copy.ideas]) expect(html).toContain(title);
    expect(html).toContain(copy.whoAreYou);
    expect(html).toContain(copy.independent);
    // The receipt of an individual: tax withheld at source, and one gold amount.
    expect(html).toContain(copy.tax(6));
    expect(html).toContain(copy.youReceive);
    expect(html).toContain(copy.authorityLine);
    expect(html).toContain('href="/inbox/o/off_ada?view=independent"');
    expect(html).not.toContain('TAVO receives');
  });

  it('says "You receive" only of an accepted offer', () => {
    const receiptOf = (html: string) => /data-receipt=""[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
    const declined = receiptOf(page([{ ...tavo, status: 'declined', awaiting: null, agreedPriceCents: null }], '/creator?who=tiktok%3Atavo'));
    expect(declined).toContain(copy.youWouldHaveReceived);
    const open = receiptOf(page([{ ...tavo, status: 'sent', awaiting: 'manager', agreedPriceCents: null }], '/creator?who=tiktok%3Atavo'));
    expect(open).toContain(copy.youWouldReceive);
    expect(open).not.toContain(copy.youWouldHaveReceived);
    const accepted = receiptOf(page([tavo], '/creator?who=tiktok%3Atavo'));
    expect(accepted).toContain(`>${copy.youReceive}<`);
  });

  it('a creator with a manager reads the commission in their own words', () => {
    const html = page([tavo, ada], '/creator?who=tiktok%3Atavo');
    expect(html).toContain('>TAVO</h1>');
    expect(html).toContain('commission (20%)');
    expect(html).not.toContain('Your commission');
    expect(html).toContain('href="/inbox/o/off_demo_tavo?view=mgr_label"');
  });

  it('a creator with no accepted offer has a designed empty line for ideas', () => {
    const html = page([radu], '/creator?who=tiktok%3Aradu');
    expect(html).toContain(copy.ideasEmpty);
  });

  it('nobody has an offer: one line, no sections', () => {
    const html = page([]);
    expect(html).toContain(copy.noCreators);
    expect(html).not.toContain(copy.offers);
  });
});
