import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { OfferSchema, type Meta, type Offer, type OffersResponse } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import type { ClientError } from '@/lib';
import { InboxIndex } from './InboxIndex';
import type { ListFilter } from './view';

const tavo = OfferSchema.parse(tavoFixture);
const as = (id: string, status: Offer['status'], name: string): Offer => ({ ...tavo, id, status, creator: { ...tavo.creator, name } });
const offers = [as('off_new', 'sent', 'Diana Albu'), as('off_acc', 'accepted', 'TAVO'), as('off_dec', 'declined', 'Irina Vertej')];

const managers = [
  { id: 'mgr_label', name: 'Velar Music', type: 'label', contact: 'Mara Dinu, Brand Partnerships', rosterByKind: { artist: 13, creator: 10 } },
  { id: 'mgr_agency', name: 'Vireo Talent', type: 'agency', contact: 'Talent desk', rosterByKind: { artist: 0, creator: 8 } },
] as unknown as Meta['managers'];

function render(filter: ListFilter, list: Offer[] = offers, fresh: string[] = []): string {
  const query = { data: { offers: list }, isPlaceholderData: false, isError: false, refetch: () => undefined } as unknown as UseQueryResult<OffersResponse, ClientError>;
  return renderToString(
    <StaticRouter location="/inbox">
      <InboxIndex
        view="mgr_label"
        onViewChange={() => undefined}
        managers={managers}
        counts={{ mgr_label: 1, mgr_agency: 0, independent: 2 }}
        offers={query}
        freshIds={new Set(fresh)}
        filter={filter}
        onFilterChange={() => undefined}
      />
    </StaticRouter>,
  ).replace(/<!-- -->/g, '');
}

const rowsOf = (html: string) => html.match(/<a\b[^>]*class="inbox-row"[\s\S]*?<\/a>/g) ?? [];

describe('InboxIndex (the inbox while no offer is open)', () => {
  it('marks an offer that arrived while the list was open with "Live", and no other row', () => {
    const rows = rowsOf(render('all', offers, ['off_new']));
    expect(rows[0]).toMatch(/inbox-live[^>]*>.*Live<\/span>/s);
    expect(rows[1]).not.toContain('inbox-live');
    expect(rows[2]).not.toContain('inbox-live');
    // Nothing is marked when nothing has just arrived.
    expect(render('all')).not.toContain('inbox-live');
  });

  it('shows one row per offer: a link to the offer with the name, the brand, the deliverable, the amount and a chip', () => {
    const rows = rowsOf(render('all'));
    expect(rows).toHaveLength(3);
    expect(rows[0]).toContain('href="/inbox/o/off_new"');
    expect(rows[0]).toContain('Diana Albu');
    expect(rows[0]).toContain('ZMEU Energy · 1 TikTok video');
    expect(rows[0]).toContain('€4,000');
    expect(rows.map((r) => /data-status="(\w+)"/.exec(r)?.[1])).toEqual(['new', 'accepted', 'declined']);
    // Status is never colour alone: the word is in every chip.
    expect(rows[0]).toMatch(/inbox-chip[^>]*>.*New<\/span>/s);
    expect(rows[1]).toMatch(/inbox-chip[^>]*>.*Accepted<\/span>/s);
    expect(rows[2]).toMatch(/inbox-chip[^>]*>.*Declined<\/span>/s);
  });

  it('keeps the avatar out of the row name read to assistive technology', () => {
    expect(rowsOf(render('all'))[0]).toMatch(/<span aria-hidden="true" class="inbox-avatar">/);
  });

  it('asks "Who are you?" with one closed button that names the point of view in use', () => {
    const html = render('all');
    const button = /<button\b[^>]*class="inbox-pov-button"[\s\S]*?<\/button>/.exec(html)?.[0] ?? '';
    expect(html).toMatch(/class="inbox-pov-label">Who are you\?<\/span>/);
    expect(button).toContain('aria-expanded="false"');
    expect(button).toMatch(/class="inbox-pov-name">Velar Music<\/span>/);
    // Its name, as read aloud, is the question and the answer.
    expect(button).toMatch(/aria-labelledby="[^"]+-label [^"]+-value"/);
    // The list of the three is not in the page until the button opens it.
    expect(html).not.toContain('inbox-pov-option');
    expect(html).not.toContain('Vireo Talent');
  });

  it('names the filter group and marks what is selected', () => {
    const html = render('accepted');
    expect(html).toContain('role="group" aria-label="Filter by status"');
    expect(html).toMatch(/aria-pressed="true" class="inbox-filter">Accepted<span class="inbox-count">1<\/span>/);
    expect(html).toMatch(/aria-pressed="false" class="inbox-filter">All<span class="inbox-count">3<\/span>/);
  });

  it('shows only the rows of the filter, and the one box when there are none', () => {
    expect(rowsOf(render('declined')).map((r) => /href="([^"]+)"/.exec(r)?.[1])).toEqual(['/inbox/o/off_dec']);
    const none = render('accepted', [offers[0]]);
    expect(rowsOf(none)).toHaveLength(0);
    expect(none).toContain('No offers here yet.');
  });

  it('has the title alone: no roster line under it', () => {
    const html = render('all');
    expect(html).toContain('<h1 class="inbox-title">Inbox</h1>');
    expect(html).not.toContain('on the roster');
  });
});
