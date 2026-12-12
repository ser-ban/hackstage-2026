import { cn } from '@/lib/cn';

export interface FitTagProps {
  /** The item's contract field `fitLevel`, passed straight through. */
  level: 'strong' | 'partial' | 'loose';
  className?: string;
}

const words = { strong: 'Strong', partial: 'Partial', loose: 'Loose' } as const;
const filled = { strong: 3, partial: 2, loose: 1 } as const;
const text = { strong: 'text-match-fg', partial: 'text-fg-1', loose: 'text-fg-3' } as const;

export function FitTag({ level, className }: FitTagProps) {
  return (
    <span data-fit={level} className={cn('inline-flex h-6 items-center gap-2 text-label', text[level], className)}>
      <span aria-hidden="true" className="inline-flex items-end gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn('w-1 rounded-[1px]', i < filled[level] ? (level === 'strong' ? 'bg-match' : 'bg-current') : 'bg-surface-3')}
            style={{ height: 6 + i * 3 }}
          />
        ))}
      </span>
      {words[level]}
    </span>
  );
}
