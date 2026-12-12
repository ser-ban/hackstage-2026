import { Activity, MapPin, Tag, Users } from 'lucide-react';
import type { Evidence } from '@shared/contracts';
import { cn } from '@/lib/cn';
import { Chip } from './Chip';

export interface EvidenceChipsProps {
  /** The server's items, rendered in order, as given. */
  evidence: Evidence[];
  /** Render only the first `max` items. Absent: all. */
  max?: number;
  className?: string;
}

const factGlyphs: Record<string, typeof MapPin> = { city: MapPin, niche: Tag, engagement: Activity, reach: Users };

/** Quotation kinds are shown in quotation marks; a label that already carries them is left as given. */
function quoted(label: string): string {
  return /^["“„]/.test(label) ? label : `“${label}”`;
}

export function EvidenceChips({ evidence, max, className }: EvidenceChipsProps) {
  const items = max === undefined ? evidence : evidence.slice(0, Math.max(0, max));
  if (items.length === 0) return null;
  return (
    <span className={cn('flex min-w-0 flex-wrap gap-1.5', className)}>
      {items.map((item, i) => {
        const isQuote = item.kind === 'caption' || item.kind === 'bio';
        const Glyph = factGlyphs[item.kind];
        return (
          <Chip key={`${item.kind}-${i}`} tone="evidence" title={item.label} icon={!isQuote && Glyph ? <Glyph aria-hidden="true" size={12} /> : undefined}>
            {isQuote ? quoted(item.label) : item.label}
          </Chip>
        );
      })}
    </span>
  );
}
