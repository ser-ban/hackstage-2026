import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SampleBrief } from '@shared/contracts';
import { sampleForTemplate } from './template-samples';

const sample = (id: string, extra: Partial<SampleBrief> = {}): SampleBrief => ({ id, lang: 'ro', label: id, text: `text of ${id}`, ...extra }) as SampleBrief;
const SAMPLES = ['s01', 's02', 's03', 's04', 's05', 's06'].map((id) => sample(id));

describe('sampleForTemplate', () => {
  it('gives each kind of tile its saved sample, in both languages', () => {
    const of = (id: string) => sampleForTemplate({ id }, SAMPLES)?.id;
    expect(of('t_launch_ro')).toBe('s01');
    expect(of('t_launch_en')).toBe('s03');
    expect(of('t_event_ro')).toBe('s05');
    expect(of('t_event_en')).toBe('s05');
    expect(of('t_app_ro')).toBe('s04');
    expect(of('t_app_en')).toBe('s04');
    expect(of('t_song_ro')).toBe('s02');
    expect(of('t_song_en')).toBe('s02');
    expect(of('t_ambassador_ro')).toBe('s06');
    expect(of('t_ambassador_en')).toBe('s06');
  });

  it('reaches every saved sample from some tile', () => {
    const ids = ['launch', 'event', 'app', 'song', 'ambassador'].flatMap((kind) => [`t_${kind}_ro`, `t_${kind}_en`]);
    const reached = new Set(ids.map((id) => sampleForTemplate({ id }, SAMPLES)?.id));
    expect([...reached].sort()).toEqual(['s01', 's02', 's03', 's04', 's05', 's06']);
  });

  it('gives null for a template it does not know, or a sample the server does not send', () => {
    expect(sampleForTemplate({ id: 't_new_ro' }, SAMPLES)).toBeNull();
    expect(sampleForTemplate({ id: 't_launch_ro' }, [sample('s02')])).toBeNull();
  });

  it('keeps the stage brief with its product phrase marked, so a tile can select it', () => {
    const stage = sample('s01', { text: 'Lansăm o băutură.', blank: { start: 7, end: 16 } });
    expect(sampleForTemplate({ id: 't_launch_ro' }, [stage])?.blank).toEqual({ start: 7, end: 16 });
  });

  it('knows every template and sample of the seed', () => {
    // The seed the server reads: a new template without a sample here would fall back to its brackets.
    const seed = readFileSync(path.join(process.cwd(), 'data/seed/briefs.json'), 'utf8');
    const templates = [...new Set([...seed.matchAll(/"(t_[a-z]+_(?:ro|en))"/g)].map((m) => m[1]))];
    const samples = [...new Set([...seed.matchAll(/"(s\d\d)"/g)].map((m) => m[1]))].map((id) => sample(id));
    expect(templates.length).toBeGreaterThan(0);
    for (const id of templates) expect(sampleForTemplate({ id }, samples), id).not.toBeNull();
  });
});
