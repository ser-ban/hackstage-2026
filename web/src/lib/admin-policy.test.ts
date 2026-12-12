import { describe, expect, it } from 'vitest';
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
