import type { SampleBrief } from '@shared/contracts';
import { Chip, Overline, Stagger } from '@/ui';
import { copy } from './copy';

export interface SampleChipsProps {
  samples: SampleBrief[];
  text: string;
  disabled?: boolean;
  onPick: (sample: SampleBrief) => void;
}

/** One chip per sample brief under its overline; the thin sample is rendered last. */
export function SampleChips({ samples, text, disabled = false, onPick }: SampleChipsProps) {
  const ordered = [...samples].sort((a, b) => Number(a.thin === true) - Number(b.thin === true));
  if (ordered.length === 0) return null;
  return (
    <div role="group" aria-label={copy.samplesLabel} className="flex flex-col gap-2">
      <Overline as="span" rule>
        {copy.samplesLabel}
      </Overline>
      <Stagger className="flex flex-wrap gap-1.5">
        {ordered.map((s) => (
          <Chip key={s.id} onClick={disabled ? undefined : () => onPick(s)} selected={text === s.text} className={disabled ? 'opacity-50' : undefined}>
            {s.label}
          </Chip>
        ))}
      </Stagger>
    </div>
  );
}
