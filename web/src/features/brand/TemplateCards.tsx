import { BadgeCheck, CalendarDays, Check, FileText, Music, Rocket, Smartphone, type LucideIcon } from 'lucide-react';
import type { BriefTemplate, SampleBrief } from '@shared/contracts';
import { cn } from '@/lib/cn';
import { Overline, Stagger } from '@/ui';
import { copy } from './copy';
import { sampleForTemplate } from './template-samples';

export type TemplateLang = 'ro' | 'en';

export interface TemplateCardsProps {
  templates: BriefTemplate[];
  /** The saved sample briefs: a tile fills the one that matches its template (template-samples.ts). */
  samples: readonly SampleBrief[];
  /** Which language's templates are shown; the switch itself sits in the composer's footer bar. */
  lang: TemplateLang;
  text: string;
  /** The tile's saved sample, or null when it has none: then the template itself is the brief to fill. */
  onPick: (template: BriefTemplate, sample: SampleBrief | null) => void;
}

// One glyph per kind of template, read from its id (`t_launch_ro`, `t_song_en`); a kind this file
// does not know gets the plain sheet.
const GLYPHS: Record<string, LucideIcon> = {
  launch: Rocket,
  event: CalendarDays,
  app: Smartphone,
  song: Music,
  ambassador: BadgeCheck,
};
/** The grid of the tiles, also of their skeletons while the page loads. */
export const TILES = 'grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] gap-3 lg:max-[1100px]:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] lg:max-[1100px]:gap-2';

const glyphOf = (id: string): LucideIcon => GLYPHS[id.replace(/^t_/, '').replace(/_(ro|en)$/, '')] ?? FileText;

/**
 * "Start from a template": a row of large tiles, one per template of the chosen language. A tile
 * is one button, at least 118 px wide and 112 px high, with a glyph at the top and the template's
 * name at the bottom; the one whose text is in the brief box is marked with the accent and a tick.
 * A tile puts a whole brief in the box, the saved sample of its kind, which can be sent as it is.
 * Sizes follow Apple's guidance for controls and type: a target well above 44 px, a 15 px label.
 */
export function TemplateCards({ templates, samples, lang, text, onPick }: TemplateCardsProps) {
  if (templates.length === 0) return null;
  const shown = templates.filter((t) => t.lang === lang);
  return (
    <div role="group" aria-label={copy.templatesLabel} className="flex flex-col gap-3">
      <Overline as="span" rule>
        {copy.templatesLabel}
      </Overline>
      {/* Keyed by language: the other set settles in, tile by tile. */}
      {/* Five tiles stay in one row in the two-column layout of a 1024 px window: 112 px and an 8 px gap there. */}
      <Stagger key={lang} className={TILES}>
        {shown.map((t) => {
          const Glyph = glyphOf(t.id);
          const sample = sampleForTemplate(t, samples);
          const selected = text === (sample?.text ?? t.text);
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onPick(t, sample)}
              className={cn(
                'press relative flex min-h-[112px] cursor-pointer flex-col items-start justify-between gap-3 rounded-[18px] border-0 p-3.5 text-left',
                'transition-[background-color,box-shadow,color] duration-quick ease-stage',
                selected
                  ? 'bg-match-wash text-fg-1 shadow-[inset_0_0_0_1.5px_var(--accent)]'
                  : 'bg-surface-1 text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-1)] hover:bg-surface-2 hover:text-fg-1 hover:shadow-[inset_0_0_0_1px_var(--rule-2)]',
              )}
            >
              <Glyph aria-hidden="true" size={24} strokeWidth={1.8} className={selected ? 'text-match' : 'text-fg-1'} />
              {selected ? <Check aria-hidden="true" size={16} strokeWidth={2.4} className="absolute right-3.5 top-3.5 text-match" /> : null}
              <span className="text-[15px] font-[600] leading-5">{t.label}</span>
            </button>
          );
        })}
      </Stagger>
    </div>
  );
}
