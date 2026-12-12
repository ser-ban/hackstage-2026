import { describe, expect, it } from 'vitest';
import { brandSteps, managerSteps } from './flow-steps';

const states = (steps: { key: string; state: string }[]) => Object.fromEntries(steps.map((step) => [step.key, step.state]));
const links = (steps: { key: string; to?: string }[]) => Object.fromEntries(steps.map((step) => [step.key, step.to]));
const offer = (id: string, status: 'sent' | 'accepted' | 'declined', createdAt: string) => ({ id, status, createdAt });

describe('the brand rail', () => {
  it('on the composer: the brief is where the visitor is and everything else is ahead', () => {
    const steps = brandSteps({ page: 'brief' });
    expect(steps.map((step) => step.label)).toEqual(['Brief', 'Match', 'Offer', 'Preview', 'Booked']);
    expect(states(steps)).toEqual({ brief: 'current', match: 'later', offer: 'later', preview: 'later', booked: 'later' });
    expect(links(steps).brief).toBe('/brand');
  });

  it('while the search runs the step is Match and the brief is behind', () => {
    expect(states(brandSteps({ page: 'match' }))).toMatchObject({ brief: 'done', match: 'current', offer: 'later' });
  });

  it('on the shortlist before any offer: Match, with the brief as a link back', () => {
    const steps = brandSteps({ page: 'campaign', campaignId: 'cmp_1', offers: [] });
    expect(states(steps)).toEqual({ brief: 'done', match: 'current', offer: 'later', preview: 'later', booked: 'later' });
    expect(links(steps)).toMatchObject({ brief: '/brand', offer: undefined, preview: undefined, booked: undefined });
  });

  it('once an offer is out the step is Offer; Preview and Booked wait for an acceptance', () => {
    const steps = brandSteps({ page: 'campaign', campaignId: 'cmp_1', offers: [offer('off_a', 'sent', '2026-12-12T10:00:00.000Z')] });
    expect(states(steps)).toEqual({ brief: 'done', match: 'done', offer: 'current', preview: 'later', booked: 'later' });
    expect(links(steps).match).toBe('/brand/c/cmp_1');
  });

  it('after an acceptance Preview leads to the first accepted offer and Booked to the summary', () => {
    const offers = [offer('off_b', 'accepted', '2026-12-12T11:00:00.000Z'), offer('off_a', 'accepted', '2026-12-12T10:00:00.000Z'), offer('off_c', 'sent', '2026-12-12T09:00:00.000Z')];
    const steps = brandSteps({ page: 'campaign', campaignId: 'cmp 1', offers });
    expect(states(steps)).toEqual({ brief: 'done', match: 'done', offer: 'current', preview: 'next', booked: 'next' });
    expect(links(steps)).toMatchObject({ preview: '/deal/off_a/content?as=brand', booked: '/brand/c/cmp%201/summary' });
  });

  it('on the content plan and on the summary the steps behind are ticked only if they happened', () => {
    const one = [offer('off_a', 'accepted', '2026-12-12T10:00:00.000Z')];
    expect(states(brandSteps({ page: 'preview', campaignId: 'cmp_1', offers: one }))).toEqual({ brief: 'done', match: 'done', offer: 'done', preview: 'current', booked: 'next' });
    // Nothing on the summary says a preview was made: the step stays a link, not a tick.
    expect(states(brandSteps({ page: 'booked', campaignId: 'cmp_1', offers: one }))).toEqual({ brief: 'done', match: 'done', offer: 'done', preview: 'next', booked: 'current' });
    // While the summary loads there are no lines yet: no tick and no link is invented.
    expect(states(brandSteps({ page: 'booked', campaignId: 'cmp_1' }))).toEqual({ brief: 'done', match: 'done', offer: 'later', preview: 'later', booked: 'current' });
  });
});

describe('the manager rail', () => {
  it('on the list: Inbox, with nothing to open yet', () => {
    const steps = managerSteps({ page: 'inbox' });
    expect(steps.map((step) => step.label)).toEqual(['Inbox', 'Decide', 'Content', 'Share']);
    expect(states(steps)).toEqual({ inbox: 'current', decide: 'later', content: 'later', share: 'later' });
  });

  it('on an open offer: Decide; the content plan opens only once the offer is accepted', () => {
    const open = managerSteps({ page: 'decide', offer: { id: 'off_a', status: 'viewed' } });
    expect(states(open)).toEqual({ inbox: 'done', decide: 'current', content: 'later', share: 'later' });
    expect(links(open)).toMatchObject({ inbox: '/inbox', content: undefined, share: undefined });
    const accepted = managerSteps({ page: 'decide', offer: { id: 'off_a', status: 'accepted' } });
    expect(states(accepted)).toEqual({ inbox: 'done', decide: 'current', content: 'next', share: 'later' });
    expect(links(accepted)).toMatchObject({ content: '/deal/off_a/content?as=manager', share: '/deal/off_a/content?as=manager' });
  });

  it('on the content plan: Content until a preview is ready, then Share, ticked once it is shared', () => {
    const base = { page: 'content' as const, offer: { id: 'off_a', status: 'accepted' as const } };
    expect(states(managerSteps({ ...base, preview: { ready: false, released: false } }))).toEqual({ inbox: 'done', decide: 'done', content: 'current', share: 'later' });
    expect(states(managerSteps({ ...base, preview: { ready: true, released: false } }))).toEqual({ inbox: 'done', decide: 'done', content: 'done', share: 'current' });
    const shared = managerSteps({ ...base, preview: { ready: true, released: true } });
    expect(shared.find((step) => step.key === 'share')).toMatchObject({ state: 'current', finished: true });
    expect(links(shared).decide).toBe('/inbox/o/off_a');
  });
});
