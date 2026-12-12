import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type Offer, type OffersResponse, type PostingTimes as PostingTimesData } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { queryKeys } from '@/lib';
import { postingTimesKey } from '@/lib/posting-hooks';
import { postingCopy } from '../content/copy';
import { PostingTimes } from '../content/PostingTimes';
import { copy } from './copy';
import { answerTimeMs, chosenCreator, creatorChoices, creatorPath, durationText, earnedFrom, engagementText, inboxOfferPath, offersOf } from './creator';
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

describe('speed: how long an answer took', () => {
  const at = (minutes: number) => new Date(Date.parse('2026-12-12T10:00:00.000Z') + minutes * 60_000).toISOString();
  const event = (type: Offer['events'][number]['type'], actor: Offer['events'][number]['actor'], minutes: number) => ({ type, actor, at: at(minutes), priceCents: null, note: null });

  it('counts from the offer being sent to the first counter, acceptance or decline of the talent side', () => {
    // The fixture: sent 14:04:11, opened, countered 14:09:40.
    expect(durationText(answerTimeMs(tavo)!)).toBe('5 min');
    expect(answerTimeMs({ events: [event('sent', 'brand', 0), event('viewed', 'manager', 5), event('declined', 'manager', 45)] })).toBe(45 * 60_000);
  });

  it('opening an offer is not an answer, and nothing the brand does is one', () => {
    expect(answerTimeMs({ events: [event('sent', 'brand', 0), event('viewed', 'manager', 5)] })).toBeNull();
    expect(answerTimeMs({ events: [event('sent', 'brand', 0), event('declined', 'brand', 30)] })).toBeNull();
  });

  it('writes a length of time in the fewest words', () => {
    expect(durationText(20_000)).toBe('under a minute');
    expect(durationText(45 * 60_000)).toBe('45 min');
    expect(durationText(3 * 3_600_000)).toBe('3 h');
    expect(durationText(130 * 60_000)).toBe('2 h 10 min');
    expect(durationText(4 * 86_400_000)).toBe('4 d');
  });
});

describe('recurring revenue: what the accepted deals bring', () => {
  const net = (item: Offer) => item.agreedPriceCents ?? 0;
  it('sums accepted deals only, per brand, and counts the brands that came back', () => {
    const second = offer('off_ada_2', 'tiktok:ada.solc', 'Ada Solc', { agreedPriceCents: 100000 });
    const other = offer('off_ada_3', 'tiktok:ada.solc', 'Ada Solc', { brand: { ...ada.brand, name: 'Brumela' }, agreedPriceCents: 50000 });
    const earned = earnedFrom([ada, adaOld, adaNew, second, other], net);
    expect(earned.deals).toBe(3);
    expect(earned.totalCents).toBe(400000 + 100000 + 50000);
    expect(earned.brands).toEqual([
      { name: ada.brand.name, deals: 2, cents: 500000 },
      { name: 'Brumela', deals: 1, cents: 50000 },
    ]);
    expect(earned.repeatBrands).toBe(1);
  });

  it('no accepted deal: nothing earned, no brand', () => {
    expect(earnedFrom([adaOld, adaNew], net)).toEqual({ totalCents: 0, deals: 0, brands: [], repeatBrands: 0 });
  });
});

const windows: PostingTimesData['windows'] = [
  { day: 'thu', from: '18:00', to: '20:00', why: 'Studentă la Cluj; joi seara prinde ieșirile de după cursuri.' },
  { day: 'sat', from: '11:00', to: '13:00', why: 'Public 18-24; sâmbăta la prânz e liber.' },
];
function posting(data: PostingTimesData | null): string {
  const client = new QueryClient();
  if (data) client.setQueryData(postingTimesKey(data.offerId), data);
  return renderToString(
    <QueryClientProvider client={client}>
      <PostingTimes offerId="off_ada" />
    </QueryClientProvider>,
  ).replace(/<!-- -->/g, '');
}

describe('when to post', () => {
  it("a suggestion the model wrote: each window with its reason under the AI mark, and the note says it is not measured", () => {
    const html = posting({ offerId: 'off_ada', source: 'ai', lang: 'ro', platform: 'tiktok', windows });
    expect(html).toContain('data-posting-times="ai"');
    expect(html).toContain(postingCopy.title);
    expect(html).toContain('Thursday');
    expect(html).toContain('18:00 to 20:00');
    expect(html).toContain(windows[0].why);
    expect(html).toContain(postingCopy.noteAi);
    expect(postingCopy.noteAi).toContain('Not measured');
    expect(html.match(/data-ai-mark|aria-label="Written by AI"|>AI</g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it('a rule of thumb carries no AI mark, and the note says it is the same for every creator', () => {
    const html = posting({ offerId: 'off_ada', source: 'fallback', lang: 'en', platform: 'instagram', windows: [{ ...windows[0], why: 'Evenings before the weekend are a common time to scroll.' }] });
    expect(html).toContain('data-posting-times="fallback"');
    expect(html).toContain(postingCopy.noteRule('Instagram'));
    expect(html).not.toContain(postingCopy.noteAi);
    expect(html).not.toContain('>AI<');
  });

  it('before the answer arrives it holds its place and claims nothing', () => {
    const html = posting(null);
    expect(html).toContain('data-posting-times="loading"');
    expect(html).not.toContain(postingCopy.noteAi);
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

  it("names what a creator gets in the product's own words, and explains at the point of need", () => {
    const html = page([tavo, radu, ada]);
    for (const word of [copy.dna.speed, copy.dna.education, copy.dna.recurring, copy.dna.control, copy.dna.ideas]) expect(html).toContain(`data-dna="${word}"`);
    // Speed: the answer time of the accepted offer. Education: why the tax line is 6%, and what Authority is.
    expect(html).toContain(copy.answeredIn('5 min'));
    expect(html).toContain(copy.whyTax(6));
    expect(html).toContain(copy.whyAuthority);
    // Recurring revenue: the total of the accepted deals, the repeat count, and the note about the demo.
    expect(html).toContain(copy.earned);
    expect(html).toContain(copy.earnedDeals(1));
    expect(html).toContain(copy.earnedRepeat(0));
    expect(html).toContain(copy.earnedNote);
  });

  it('an offer with no answer says so, and a creator with no accepted deal has earned nothing yet', () => {
    const waiting = { ...radu, events: radu.events.slice(0, 2) };
    const html = page([waiting], '/creator?who=tiktok%3Aradu');
    expect(html).toContain(copy.notAnswered);
    expect(html).toContain(copy.earnedEmpty);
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
    // No tax line for a managed creator, and the line under the receipt says why.
    expect(html).toContain('data-why="company"');
    expect(html).toContain('company invoices Lyren, so nothing is withheld');
    expect(html).not.toContain(copy.whyTax(6));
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
