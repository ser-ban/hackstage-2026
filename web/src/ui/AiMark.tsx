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
        className={cn('inline-flex h-5 select-none items-center rounded-sm bg-surface-3 px-1.5 align-[0.1em] text-micro uppercase text-fg-2')}
      >
        AI
      </span>
      {children ? '\u00a0' : null}
      {children}
    </span>
  );
}
