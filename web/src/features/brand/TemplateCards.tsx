import type { BriefTemplate } from '@shared/contracts';
import { Chip, Overline, Stagger } from '@/ui';
import { copy } from './copy';

export type TemplateLang = 'ro' | 'en';

export interface TemplateChipsProps {
  templates: BriefTemplate[];
  /** Which language's templates are shown; the switch itself sits in the composer's footer bar. */
  lang: TemplateLang;
  text: string;
  onPick: (template: BriefTemplate) => void;
}

/** "Start from a template": one compact row of chips under its overline, filtered by the RO / EN switch. */
export function TemplateChips({ templates, lang, text, onPick }: TemplateChipsProps) {
  if (templates.length === 0) return null;
  const shown = templates.filter((t) => t.lang === lang);
  return (
    <div role="group" aria-label={copy.templatesLabel} className="flex flex-col gap-2">
      <Overline as="span" rule>
        {copy.templatesLabel}
      </Overline>
      {/* Keyed by language: the other set settles in, chip by chip. */}
      <Stagger key={lang} className="flex min-h-6 flex-wrap gap-1.5">
        {shown.map((t) => (
          <Chip key={t.id} onClick={() => onPick(t)} selected={text === t.text}>
            {t.label}
          </Chip>
        ))}
      </Stagger>
    </div>
  );
}
