import { useState } from 'react';
import type { BriefTemplate } from '@shared/contracts';
import { Chip, Tabs } from '@/ui';
import { copy } from './copy';

export interface TemplateChipsProps {
  templates: BriefTemplate[];
  text: string;
  onPick: (template: BriefTemplate) => void;
}

/** "Start from a template": an RO / EN switch (default RO) over the template chips. */
export function TemplateChips({ templates, text, onPick }: TemplateChipsProps) {
  const [lang, setLang] = useState<'ro' | 'en'>('ro');
  if (templates.length === 0) return null;
  const shown = templates.filter((t) => t.lang === lang);
  return (
    <div role="group" aria-label={copy.templatesLabel} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <span className="text-label text-fg-3">{copy.templatesLabel}</span>
        <Tabs
          value={lang}
          onChange={(v) => setLang(v === 'en' ? 'en' : 'ro')}
          items={[
            { value: 'ro', label: 'RO' },
            { value: 'en', label: 'EN' },
          ]}
          className="[&_[role=tab]]:h-9"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {shown.map((t) => (
          <Chip key={t.id} onClick={() => onPick(t)} selected={text === t.text}>
            {t.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}
