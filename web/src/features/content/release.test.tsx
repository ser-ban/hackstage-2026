// The release step on the content plan page (docs/15-content-addon.md section 15): the manager
// sees a finished preview first and shares it; until then the brand's page waits.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ContentPlanSchema, OfferSchema, type ContentPlan, type ContentPreview } from '@shared/contracts';
import { tavoOffer as tavoFixture } from '@shared/fixtures.test-data';
import { contentPlanKey, queryKeys } from '@/lib';
import { ContentPlanPage } from './ContentPlanPage';
import { previewCopy as copy } from './copy';
import { awaitsRelease, previewShownToBrand } from './preview';
import { PreviewPanel } from './PreviewPanel';

// A server render does not run layout effects, and React says so once per component that has one
// (the router, the motion library). That line is not about this page; anything else still prints.
beforeAll(() => {
  const print = console.error;
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('useLayoutEffect does nothing on the server')) return;
    print(...args);
  });
});
afterAll(() => {
  vi.restoreAllMocks();
});

const offer = OfferSchema.parse(tavoFixture);
const concept = {
  id: 'k1',
  format: 'pov',
  title: 'Ultimele repetiții',
  hook: 'TAVO ia doza de lângă amplificator.',
  voiceover: ['Mai trec o dată prin set.'],
  beats: ['Ia doza', 'O deschide', 'O pune înapoi'],
  onScreenText: ['înainte de repetiție'],
  caption: 'Îmi iau doza la repetiții. #ad',
  sound: 'trap instrumental lent',
  whyItFits: 'TAVO scrie că repetă pentru sezonul de festivaluri.',
};
const NONE = { status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false } as const;
const CLIP = { ...NONE, status: 'ready', kind: 'video', url: '/api/media/preview/off_demo_tavo-k2.mp4', posterUrl: '/api/media/preview/off_demo_tavo-k2.jpg', saved: true, clipKind: 'talking', face: 'fictional', voice: 'cloned' } as const;
/** What the server gives the brand of a preview that has not been shared. */
const HELD = { ...NONE, status: 'ready', kind: 'video', released: false } as const;

const planWith = (preview: ContentPreview, faceReference: ContentPlan['faceReference']): ContentPlan =>
  ContentPlanSchema.parse({
    offerId: offer.id,
    source: 'ai',
    lang: 'ro',
    concepts: [concept, { ...concept, id: 'k2', format: 'day_in_life', title: 'Pauză în culise' }, { ...concept, id: 'k3', format: 'get_ready', title: 'Pregătire' }],
    approvedConceptId: 'k2',
    approvedAt: '2026-12-12T12:10:00.000Z',
    mediaPolicy: 'preview_allowed',
    productPhotoUrl: null,
    faceReference,
    likenessConsent: 'preview',
    preview,
    createdAt: '2026-12-12T12:00:00.000Z',
  });
const FACE = { url: '/api/media/person/tavo.jpg', kind: 'fictional' } as const;

/** The page as it is drawn for one side, from the plan that side is given. No request is made. */
function page(viewer: 'manager' | 'brand', plan: ContentPlan): string {
  const client = new QueryClient();
  client.setQueryData(queryKeys.offer(offer.id), offer);
  client.setQueryData(contentPlanKey(offer.id, viewer), plan);
  // The page's shell reads the route matches, so it is drawn inside a data router.
  const router = createMemoryRouter([{ path: '/deal/:offerId/content', element: <ContentPlanPage /> }], { initialEntries: [`/deal/${offer.id}/content?as=${viewer}`] });
  const html = renderToString(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return html.replace(/<!-- -->/g, '');
}

describe("the manager's page", () => {
  it('a finished preview that is not shared: the clip, one line, one button that names the brand', () => {
    const html = page('manager', planWith({ ...CLIP, released: false }, FACE));
    expect(html).toContain('data-preview="ready"');
    expect(html).toContain('off_demo_tavo-k2.mp4');
    expect(html).toContain('data-release="private"');
    expect(html).toContain('Only you can see this preview.');
    expect(html).toMatch(/<button[^>]*class="[^"]*btn-ink[^"]*"[^>]*>.*?Share with ZMEU Energy/);
    // One ink button in this state.
    expect(html.match(/btn-ink/g)).toHaveLength(1);
    expect(html).not.toContain('Shared with');
    expect(html).not.toContain('Waiting for');
  });

  it('a plan written before the step existed reads as not shared', () => {
    const html = page('manager', planWith(CLIP, FACE));
    expect(html).toContain('Only you can see this preview.');
    expect(html).toContain('Share with ZMEU Energy');
  });

  it('after sharing: the line that says so, and no button', () => {
    const html = page('manager', planWith({ ...CLIP, released: true }, FACE));
    expect(html).toContain('data-release="shared"');
    expect(html).toContain('Shared with ZMEU Energy.');
    expect(html).not.toContain('Only you can see this preview.');
    expect(html).not.toContain('Share with ZMEU Energy');
    expect(html).not.toContain('btn-ink');
    expect(html).toContain('off_demo_tavo-k2.mp4');
  });

  it('while the clip renders there is nothing to share yet', () => {
    const html = page('manager', planWith({ ...NONE, status: 'rendering', kind: 'video', clipKind: 'talking', face: 'fictional' }, FACE));
    expect(html).toContain('Rendering preview.');
    expect(html).not.toContain('data-release');
  });
});

describe("the brand's page", () => {
  it('before the manager shares: a placeholder that names who it waits for, and nothing of the clip', () => {
    // As the server sends it: the status alone, and no face reference.
    const html = page('brand', planWith(HELD, null));
    expect(html).toContain('data-preview="withheld"');
    expect(html).toContain('Waiting for Velar Music to share the preview.');
    expect(html).not.toMatch(/<video|\.mp4|\.jpg|<img/);
    expect(html).not.toContain('data-release');
    expect(html).not.toContain('Share with');
    expect(html).not.toContain('Saved run.');
    expect(html).not.toContain('Consent on record');
    expect(html).not.toContain('btn-ink');
    // The approved concept is still on the page, on the stage where the clip will be.
    expect(html).toContain('data-layout="stage"');
    expect(html).toContain('Pauză în culise');
  });

  it('after the manager shares: the clip, and no word about sharing', () => {
    const html = page('brand', planWith({ ...CLIP, released: true }, FACE));
    expect(html).toContain('data-preview="ready"');
    expect(html).toContain('off_demo_tavo-k2.mp4');
    expect(html).toContain('Fictional person. Generated face.');
    expect(html).not.toContain('Waiting for');
    expect(html).not.toContain('data-release');
  });

  it('with no preview the page is as before: no placeholder', () => {
    const html = page('brand', planWith({ ...NONE, released: false }, FACE));
    expect(html).not.toContain('data-preview');
    expect(html).not.toContain('Waiting for');
  });
});

describe('the placeholder itself', () => {
  const panel = (preview: ContentPreview, waitingFor?: string) =>
    renderToString(<PreviewPanel preview={preview} onScreenText={['x']} canStart={false} onStart={() => undefined} waitingFor={waitingFor} />).replace(/<!-- -->/g, '');

  it('is a status line under an empty frame; an independent creator shares their own', () => {
    const html = panel(HELD, 'Ada Solc');
    expect(html).toContain('role="status"');
    expect(html).toContain('Waiting for Ada Solc to share the preview.');
    expect(html).not.toMatch(/<video|<img|<button/);
  });

  it('is not drawn while the clip renders, or for a side that is not waiting', () => {
    expect(panel({ ...HELD, status: 'rendering' }, 'Velar Music')).not.toContain('Waiting for');
    expect(panel({ ...CLIP, released: false })).not.toContain('Waiting for');
  });
});

describe('a preview that failed', () => {
  const panel = (preview: ContentPreview) =>
    renderToString(<PreviewPanel preview={preview} onScreenText={['x']} canStart onStart={() => undefined} />).replace(/<!-- -->/g, '');

  it('says why when the voice could not be made, and offers one more try; any other failure reads as before', () => {
    const refused = panel({ ...NONE, status: 'failed', kind: 'video', clipKind: 'talking', failure: 'voice_unavailable' });
    expect(refused).toContain('data-preview="failed"');
    expect(refused).toContain('The voice cannot be made right now, so a talking preview cannot be made either.');
    expect(refused).not.toContain('Preview failed.');
    expect(refused).toContain(copy.retry);
    const other = panel({ ...NONE, status: 'failed', kind: 'video', clipKind: 'talking' });
    expect(other).toContain('Preview failed.');
    expect(other).not.toContain('The voice cannot be made');
  });
});

describe('what the page works out', () => {
  const plan = { mediaPolicy: 'preview_allowed', approvedConceptId: 'k2', preview: HELD, faceReference: null } as const;

  it("the brand's preview area does not depend on the kind of clip, which it is not told before the release", () => {
    expect(previewShownToBrand(plan, { id: 'k2' })).toBe(true);
    expect(previewShownToBrand(plan, { id: 'k1' })).toBe(false);
    expect(previewShownToBrand({ ...plan, preview: NONE }, { id: 'k2' })).toBe(false);
    expect(previewShownToBrand({ ...plan, mediaPolicy: 'strategy_only' }, { id: 'k2' })).toBe(false);
    expect(previewShownToBrand({ ...plan, preview: { ...HELD, status: 'rendering' } }, { id: 'k2' })).toBe(true);
  });

  it('a finished preview waits for the release; one without the flag does too', () => {
    expect(awaitsRelease({ status: 'ready', released: false })).toBe(true);
    expect(awaitsRelease({ status: 'ready' })).toBe(true);
    expect(awaitsRelease({ status: 'ready', released: true })).toBe(false);
    expect(awaitsRelease({ status: 'rendering', released: false })).toBe(false);
    expect(awaitsRelease({ status: 'none' })).toBe(false);
  });

  it('the strings pass the copy rules: no exclamation mark, no banned word', () => {
    const strings = [copy.onlyYou, copy.share('ZMEU Energy'), copy.shared('ZMEU Energy'), copy.shareError, copy.waitingFor('Velar Music')].join(' ');
    expect(strings).not.toMatch(/!|seamless|effortless|powerful|unlock|elevate|guaranteed|official/i);
    expect(copy.share('ZMEU Energy')).toBe('Share with ZMEU Energy');
  });
});
