import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Concept } from '@shared/contracts';
import { ConceptCard } from './ConceptCard';

const concept = {
  id: 'k1',
  format: 'pov',
  title: 'The walk to the stage',
  hook: 'POV: the song starts as you reach the gate.',
  voiceover: ['This is the line the creator says.'],
  beats: ['First shot at the gate.', 'Second shot in the crowd.'],
  onScreenText: ['Gate opens at six'],
  caption: 'Ready for summer. #ad',
  sound: 'The chorus of the song, from second twelve.',
  whyItFits: 'The audience is at festivals all summer.',
  previewable: true,
} as unknown as Concept;

function render(details?: { open: boolean; onToggle: () => void }): string {
  return renderToString(<ConceptCard concept={concept} source="fallback" state="open" approvedBy="" details={details} />).replace(/<!-- -->/g, '');
}

describe('ConceptCard that opens (the studio)', () => {
  it('closed: shows the title and the hook, and keeps the rest out of the page', () => {
    const html = render({ open: false, onToggle: () => undefined });
    expect(html).toContain('The walk to the stage');
    expect(html).toContain('POV: the song starts as you reach the gate.');
    for (const hidden of ['This is the line the creator says.', 'First shot at the gate.', 'Gate opens at six', 'Ready for summer. #ad', 'The chorus of the song', 'The audience is at festivals']) {
      expect(html).not.toContain(hidden);
    }
    expect(html).toMatch(/<button type="button" class="concept-more" aria-expanded="false">Show details/);
  });

  it('open: shows the whole concept, and the button says it hides it', () => {
    const html = render({ open: true, onToggle: () => undefined });
    for (const shown of ['This is the line the creator says.', 'First shot at the gate.', 'Gate opens at six', 'Ready for summer. #ad', 'The chorus of the song', 'The audience is at festivals']) {
      expect(html).toContain(shown);
    }
    expect(html).toMatch(/class="concept-more" aria-expanded="true" aria-controls="[^"]+">Hide details/);
    const controls = /aria-controls="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`id="${controls}"`);
  });

  it('without the option the whole concept is always on the card, with no button', () => {
    const html = render();
    expect(html).toContain('First shot at the gate.');
    expect(html).toContain('The audience is at festivals');
    expect(html).not.toContain('concept-more');
  });
});
