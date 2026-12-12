import type { ReactNode } from 'react';
import { cn } from '@/lib';

/**
 * Local until `Quote` can show its whole text (REQ-inbox-06): the same block, without the
 * four-line clamp, so the manager reads the brief to its last word (the budget is often there).
 */
export function BriefQuote({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <figure className={cn('m-0 self-start border-l-2 border-rule-3 pl-4', className)}>
      <blockquote className="m-0 whitespace-pre-wrap break-words text-body-lg text-fg-1">{children}</blockquote>
    </figure>
  );
}
