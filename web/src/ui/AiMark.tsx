import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface AiMarkProps {
  /** The model-written sentence; rendered right after the badge so they cannot be cropped apart. */
  children?: ReactNode;
  /** Pass the item's reasonSource straight through; `template` renders the children with no badge. */
  source?: 'ai' | 'template';
  className?: string;
}

const TITLE = 'Written by an AI model from public profile data. Can be wrong.';

export function AiMark({ children, source = 'ai', className }: AiMarkProps) {
  if (source === 'template') return <span className={className}>{children}</span>;
  return (
    <span data-ai="" className={className}>
      {/* The badge leads the sentence, so a line clamp on the parent can never cut it off. */}
      <span
        title={TITLE}
        aria-label={TITLE}
        className={cn(
          'inline-flex h-4 select-none items-center rounded-[4px] bg-tint-2 px-1 align-[0.12em] text-[10px] font-[620] uppercase leading-none tracking-[0.07em] text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-2)]',
        )}
      >
        AI
      </span>
      {children ? ' ' : null}
      {children}
    </span>
  );
}
