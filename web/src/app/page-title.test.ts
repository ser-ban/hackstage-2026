import { describe, expect, it } from 'vitest';
import { APP_NAME } from '@shared/constants';
import { pageTitle } from './page-title';

describe('document title per route', () => {
  it('is the product name alone on the entry page', () => {
    expect(pageTitle('/')).toBe(APP_NAME);
  });

  it('names the screen after the product on every route', () => {
    const expected: Record<string, string> = {
      '/brand': 'Brief',
      '/brand/c/cmp_demo': 'Shortlist and offers',
      '/brand/c/cmp_demo/summary': 'Booking summary',
      '/inbox': 'Inbox',
      '/inbox/o/off_demo_tavo': 'Offer',
      '/deal/off_demo_tavo/content': 'Content plan',
      '/studio': 'Song studio',
      '/ops': 'Ops',
      '/lab/matchfield': 'Match field lab',
      '/lab/ui': 'Primitives',
      '/nowhere': 'Page not found',
    };
    for (const [path, screen] of Object.entries(expected)) expect(pageTitle(path), path).toBe(`${APP_NAME} · ${screen}`);
  });
});
