import { Play } from 'lucide-react';
import { PageShell } from '@/ui';
import { EntryDoors } from './EntryDoors';
import { LandingSections } from './landing/LandingSections';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = {
  // Temporary, until the film is delivered.
  videoPlaceholder: 'Video placeholder',
  videoNote: 'Temporary. The film goes here and fills this area.',
} as const;

/**
 * The film at the top of `/`. TEMPORARY: a placeholder until the video is delivered. To put the
 * film in, replace the inside of this block with
 * `<video autoPlay muted loop playsInline className="h-full w-full object-cover" src="..." />`;
 * the block already takes whatever height the page has left, and crops to it.
 */
function HeroFilm() {
  return (
    <div
      role="img"
      aria-label={copy.videoPlaceholder}
      className="relative flex min-h-[150px] flex-1 items-center justify-center overflow-hidden border-b border-rule-1 bg-surface-2"
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 22px, rgba(253, 253, 253, 0.03) 22px 23px)' }}
    >
      <div aria-hidden="true" className="flex flex-col items-center gap-2 px-4 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center border border-rule-3 text-fg-2">
          <Play size={20} strokeWidth={1.4} />
        </span>
        <p className="m-0 mt-1 text-micro text-fg-2">{copy.videoPlaceholder}</p>
        <p className="m-0 text-label text-fg-4">{copy.videoNote}</p>
      </div>
    </div>
  );
}

/**
 * `/`: the way in (docs/19-frontend-reference.md, section 5). The film at the top, a little over
 * half of the first screen, so the headline under it shows before any scroll. Under it what the
 * product does and the three ways in (EntryDoors).
 */
export function RoleEntry() {
  return (
    <PageShell area="neutral" register="stage" width="wide" className="flex flex-col !px-0 !pb-0 !pt-0">
      {/* The film's slot: the block inside takes all of it. */}
      <div className="flex h-[40vh] min-h-[150px] shrink-0 flex-col [@media(max-height:640px)]:h-[26vh]">
        <HeroFilm />
      </div>
      <EntryDoors />
      <LandingSections />
    </PageShell>
  );
}
