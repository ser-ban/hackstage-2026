import { describe, expect, it } from 'vitest';
import { CONTENT_POLL_MS, CONTENT_ROW_POLL_MS, CONTENT_ROW_SHARED_POLL_MS, contentRefetchInterval, contentRowRefetchInterval } from './content-hooks';
import { adminQueryEnabled, adminRefetchInterval, offerRefetchInterval, POLL_MS } from './hooks';

describe('admin stats request policy (/ops)', () => {
  it('does not call the admin endpoints until a token is present', () => {
    expect(adminQueryEnabled('')).toBe(false);
    expect(adminQueryEnabled('   ')).toBe(false);
    expect(adminQueryEnabled('secret')).toBe(true);
  });

  it('polls while the token is accepted and stops after a 401', () => {
    expect(adminRefetchInterval(null)).toBe(5_000);
    expect(adminRefetchInterval(undefined)).toBe(5_000);
    expect(adminRefetchInterval({ status: 500 })).toBe(5_000);
    expect(adminRefetchInterval({ status: 401 })).toBe(false);
  });
});

describe('one offer request policy (/inbox/o/:id)', () => {
  it('polls every second and stops once the offer is known not to exist', () => {
    expect(offerRefetchInterval(null)).toBe(POLL_MS);
    expect(offerRefetchInterval(undefined)).toBe(POLL_MS);
    expect(offerRefetchInterval({ status: 500 })).toBe(POLL_MS);
    expect(offerRefetchInterval({ status: 0 })).toBe(POLL_MS);
    expect(offerRefetchInterval({ status: 404 })).toBe(false);
  });
});

describe('content plan request policy (/deal/:offerId/content)', () => {
  it('polls every two seconds and stops once the offer is known not to exist (a reset on stage)', () => {
    expect(contentRefetchInterval(null)).toBe(CONTENT_POLL_MS);
    expect(contentRefetchInterval(undefined)).toBe(CONTENT_POLL_MS);
    // Not accepted yet, or a server error: the plan may still come.
    expect(contentRefetchInterval({ status: 409 })).toBe(CONTENT_POLL_MS);
    expect(contentRefetchInterval({ status: 500 })).toBe(CONTENT_POLL_MS);
    expect(contentRefetchInterval({ status: 404 })).toBe(false);
  });
});

describe('content plan request policy of a tracker row (/brand/c/:campaignId)', () => {
  it('asks every six seconds until a preview is shared, then every twenty, and never after a 404', () => {
    expect(contentRowRefetchInterval(null, undefined)).toBe(CONTENT_ROW_POLL_MS);
    expect(contentRowRefetchInterval(null, { status: 'none' })).toBe(CONTENT_ROW_POLL_MS);
    expect(contentRowRefetchInterval(null, { status: 'rendering', released: false })).toBe(CONTENT_ROW_POLL_MS);
    // Ready and still the manager's alone: the row is waiting for the share.
    expect(contentRowRefetchInterval(null, { status: 'ready', released: false })).toBe(CONTENT_ROW_POLL_MS);
    expect(contentRowRefetchInterval(null, { status: 'ready', released: true })).toBe(CONTENT_ROW_SHARED_POLL_MS);
    expect(contentRowRefetchInterval({ status: 404 }, { status: 'ready', released: true })).toBe(false);
    expect(CONTENT_ROW_POLL_MS).toBeGreaterThan(CONTENT_POLL_MS);
  });
});
