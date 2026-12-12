import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LikenessRosterItemSchema, type LikenessRoster, type LikenessRosterItem } from '@shared/contracts';
import { withLikenessChange } from '@/lib';
import { likenessCopy as copy } from './copy';
import { consentBlocks, consentCounts, dateToSave, levelInForce, likenessPath, todayIso, withToggled } from './likeness';
import { ConsentFoot, ConsentTag, LikenessPanel } from './LikenessSheet';

const tavo: LikenessRosterItem = LikenessRosterItemSchema.parse({
  creatorId: 'tiktok:tavo',
  name: 'TAVO',
  handle: 'tavo',
  tier: 'macro',
  platform: 'tiktok',
  authority: 88,
  consent: 'preview',
  faceOnFile: true,
  faceKind: 'fictional',
  voiceOnFile: true,
  excluded: [],
  until: null,
  updatedAt: '2026-12-12T12:40:00.000Z',
});
const diana: LikenessRosterItem = { ...tavo, creatorId: 'instagram:kosmetika.diana.blu', name: 'Diana Albu', handle: 'kosmetika.diana.blu', platform: 'instagram', consent: 'licensed', faceOnFile: false, faceKind: null, voiceOnFile: false, excluded: ['gambling'], until: '2027-06-30' };
const ema: LikenessRosterItem = { ...diana, creatorId: 'tiktok:stil.de.birou.cu.ema', name: 'Ema Cojocaru', handle: 'stil.de.birou.cu.ema', platform: 'tiktok', tier: 'mid', consent: 'none', excluded: [], until: null, updatedAt: null };

/** The record as the sheet draws it. No request is made. React's text seams are dropped so sentences can be matched. */
function panel(item: LikenessRosterItem): string {
  const html = renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <LikenessPanel item={item} />
    </QueryClientProvider>,
  );
  return html.replace(/<!-- -->/g, '');
}
const checked = (html: string, label: string) => new RegExp(`aria-checked="true"[^>]*>(<span[^>]*></span>)?<span[^>]*>${label}<`).test(html);
const pressed = (html: string) => [...html.matchAll(/aria-pressed="(true|false)"[^>]*>.*?<span class="truncate">([^<]+)</g)].filter((m) => m[1] === 'true').map((m) => m[2]);

describe('the record in the sheet', () => {
  it('previews only, with a generated portrait and a voice sample on file', () => {
    const html = panel(tavo);
    expect(html).toContain('TAVO');
    expect(html).toContain('@tavo');
    // The level is a radio group of three, with the sentence of the chosen one under it.
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain(`aria-label="${copy.levelLabel}"`);
    expect(html.match(/role="radio"/g)).toHaveLength(3);
    expect(checked(html, 'Previews only')).toBe(true);
    expect(html).toContain('Generated previews of approved concepts. Never published.');
    expect(html).not.toContain(copy.allows.licensed);
    expect(html).toContain('Generated portrait of a fictional profile.');
    expect(html).toContain('Sample given with consent.');
    expect(html).not.toContain('Not on file.');
    // Five categories as toggle buttons, none pressed; no end date, so no button that clears one.
    expect(html.match(/aria-pressed=/g)).toHaveLength(5);
    expect(pressed(html)).toEqual([]);
    expect(html).toContain('type="date"');
    expect(html).toContain('Empty means no end date.');
    expect(html).not.toContain(copy.clearDate);
    expect(html).toContain('Example. Fictional profile.');
    expect(html).toContain('Last changed 12 Dec 2026.');
  });

  it('licensed: the sentence says what the level allows and that this demo makes no such clip', () => {
    const html = panel(diana);
    expect(checked(html, 'Licensed clips')).toBe(true);
    expect(html).toContain('Clips a brand may publish, each one approved by you first. Not available in this demo.');
    expect(html.match(/Not on file\./g)).toHaveLength(2);
    expect(pressed(html)).toEqual(['Gambling']);
    expect(html).toContain('value="2027-06-30"');
    expect(html).toContain(copy.clearDate);
    expect(html).not.toContain(copy.untilPassed);
  });

  it('no AI use, and a creator with no record has no change date', () => {
    const html = panel(ema);
    expect(checked(html, 'No AI use')).toBe(true);
    expect(html).toContain('No generated face or voice. Concepts only.');
    expect(html).not.toContain('Last changed');
  });

  it('a photo given with consent is named as one; an end date that has passed is said', () => {
    const html = panel({ ...diana, faceOnFile: true, faceKind: 'consented', until: '2026-01-31' });
    expect(html).toContain('Photo given with consent.');
    expect(html).toContain('This date has passed. The level counts as no AI use.');
    expect(html).not.toContain('Empty means no end date.');
  });

  it('no euro amount and no word the copy rules ban, in any string', () => {
    const strings = JSON.stringify(Object.values(copy).map((value) => (typeof value === 'function' ? value('TAVO' as never) : value)));
    expect(`${strings} ${panel(tavo)} ${panel(diana)}`).not.toMatch(/€|\bEUR\b|!|seamless|effortless|powerful|unlock|elevate|guaranteed|official|trending|viral/i);
  });
});

describe('the tag and the button on a roster card', () => {
  const render = (item: LikenessRosterItem) => renderToString(<ConsentFoot item={item} onOpen={() => undefined} />).replace(/<!-- -->/g, '');

  it('the tag is text, one of three', () => {
    expect(renderToString(<ConsentTag item={tavo} />)).toContain('Previews only');
    expect(renderToString(<ConsentTag item={diana} />)).toContain('Licensed clips');
    expect(renderToString(<ConsentTag item={ema} />)).toContain('No AI use');
    expect(renderToString(<ConsentTag item={tavo} />)).toContain('data-consent="preview"');
  });

  it('a real button, named for the creator and the level, that opens a dialog', () => {
    const html = render(diana);
    expect(html).toMatch(/^<button type="button"/);
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('Likeness and consent for Diana Albu:');
    expect(html).toContain('Licensed clips');
  });

  it('shows the level that holds today: none once the end date has passed', () => {
    const html = render({ ...diana, until: '2026-01-31' });
    expect(html).toContain('No AI use');
    expect(html).not.toContain('Licensed clips');
  });
});

describe('what the page works out from a record', () => {
  it('the level in force and the counts of the header row', () => {
    expect(levelInForce(diana, '2027-06-30')).toBe('licensed');
    expect(levelInForce(diana, '2027-07-01')).toBe('none');
    expect(todayIso(new Date('2026-12-12T22:30:00.000Z'))).toBe('2026-12-12');
    expect(consentCounts([tavo, diana, ema, ema], '2026-12-12')).toEqual({ preview: 1, licensed: 1, none: 2 });
    expect(consentCounts([tavo, diana, ema], '2027-07-01')).toEqual({ preview: 1, licensed: 0, none: 2 });
    expect(copy.counts.preview(1)).toBe('allows previews');
    expect(copy.counts.preview(4)).toBe('allow previews');
  });

  it('a category is switched on and off, in the order of the fixed list', () => {
    expect(withToggled([], 'tobacco')).toEqual(['tobacco']);
    expect(withToggled(['tobacco'], 'alcohol')).toEqual(['alcohol', 'tobacco']);
    expect(withToggled(['alcohol', 'tobacco', 'crypto'], 'tobacco')).toEqual(['alcohol', 'crypto']);
  });

  it('the date field: a day is saved, an empty field clears, a year still being typed waits', () => {
    expect(dateToSave('2027-06-30')).toBe('2027-06-30');
    expect(dateToSave('')).toBeNull();
    for (const typing of ['0002-06-30', '0020-06-30', '0202-06-30', '2027-02-30', '2027-6-3', 'soon']) expect(dateToSave(typing)).toBeUndefined();
  });

  it('the list shows a change before the server answers, and only on that creator', () => {
    const roster: LikenessRoster = { managerId: 'mgr_label', creators: [tavo, diana, ema] };
    const next = withLikenessChange(roster, ema.creatorId, { consent: 'preview', excluded: ['crypto'] });
    expect(next.creators[2]).toMatchObject({ consent: 'preview', excluded: ['crypto'], until: null, faceOnFile: false });
    expect(next.creators.slice(0, 2)).toEqual([tavo, diana]);
    expect(withLikenessChange(roster, diana.creatorId, { until: null }).creators[1]).toMatchObject({ consent: 'licensed', until: null, excluded: ['gambling'] });
    expect(roster.creators[2].consent).toBe('none');
  });

  it("the link from a content plan opens that creator's record on the studio", () => {
    expect(likenessPath('tiktok:tavo')).toBe('/studio?likeness=tiktok%3Atavo');
  });
});

describe('the content plan: a talking preview and a level of none', () => {
  const NONE = { status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: false, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false } as const;
  const face = { url: '/api/media/person/tavo.jpg', kind: 'fictional' } as const;
  const plan = { mediaPolicy: 'preview_allowed', approvedConceptId: 'k2', preview: NONE, faceReference: face, likenessConsent: 'none' } as const;
  const talking = { id: 'k2', format: 'day_in_life' } as const;
  const faceless = { id: 'k1', format: 'pov' } as const;

  it('says so in place of the control, on the approved concept that puts the creator on camera', () => {
    expect(consentBlocks(plan, talking)).toBe(true);
    expect(consentBlocks({ ...plan, preview: { ...NONE, status: 'failed' } }, talking)).toBe(true);
  });

  it('not at preview or licensed, and not when the server sends no level', () => {
    expect(consentBlocks({ ...plan, likenessConsent: 'preview' }, talking)).toBe(false);
    expect(consentBlocks({ ...plan, likenessConsent: 'licensed' }, talking)).toBe(false);
    expect(consentBlocks({ ...plan, likenessConsent: undefined }, talking)).toBe(false);
  });

  it('not for a faceless concept, another concept, a deal that is strategy only, or a creator with no face reference', () => {
    expect(consentBlocks({ ...plan, approvedConceptId: 'k1' }, faceless)).toBe(false);
    expect(consentBlocks(plan, { id: 'k3', format: 'get_ready' })).toBe(false);
    expect(consentBlocks({ ...plan, mediaPolicy: 'strategy_only' }, talking)).toBe(false);
    expect(consentBlocks({ ...plan, faceReference: null }, talking)).toBe(false);
  });

  it('a preview that exists keeps playing: nothing is put in its place', () => {
    for (const status of ['queued', 'rendering', 'ready'] as const) expect(consentBlocks({ ...plan, preview: { ...NONE, status } }, talking)).toBe(false);
  });
});
