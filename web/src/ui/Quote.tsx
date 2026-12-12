import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface QuoteProps {
  /** The quoted text, as written by the brand. */
  children?: ReactNode;
  /** Who said it; one line under the text. */
  attribution?: string;
  className?: string;
}

/** The brief quote block. The brand's text, never model text. */
export function Quote({ children, attribution, className }: QuoteProps) {
  return (
    <figure className={cn('m-0 self-start border-l-2 border-rule-3 pl-4', className)}>
      <blockquote
        className="m-0 text-body-lg text-fg-1"
        title={typeof children === 'string' ? children : undefined}
        style={{ display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {children}
      </blockquote>
      {attribution ? <figcaption className="mt-1 text-label text-fg-3">{attribution}</figcaption> : null}
    </figure>
  );
}
