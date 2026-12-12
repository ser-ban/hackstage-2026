import { cn } from '@/lib/cn';

export interface FitTagProps {
  /** The item's contract field `fitLevel`, passed straight through. */
  level: 'strong' | 'partial' | 'loose';
  className?: string;
}

const words = { strong: 'Strong', partial: 'Partial', loose: 'Loose' } as const;
const filled = { strong: 3, partial: 2, loose: 1 } as const;
const text = { strong: 'text-match-fg', partial: 'text-fg-1', loose: 'text-fg-3' } as const;

/** The fit in a word, with a three-step meter beside it. Never a number. */
export function FitTag({ level, className }: FitTagProps) {
  return (
    <span data-fit={level} className={cn('inline-flex h-5 items-center gap-1.5 whitespace-nowrap text-[12px] font-[560] leading-4', text[level], className)}>
      <span aria-hidden="true" className="inline-flex items-center gap-[2px]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn('h-[4px] w-[9px] rounded-full', i < filled[level] ? (level === 'strong' ? 'bg-match' : 'bg-current') : 'bg-rule-2')}
          />
        ))}
      </span>
      {words[level]}
    </span>
  );
}
