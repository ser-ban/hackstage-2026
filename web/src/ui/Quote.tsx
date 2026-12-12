import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface QuoteProps {
  /** The quoted text, as written by the brand. */
  children?: ReactNode;
  /** Who said it; one line under the text. */
  attribution?: string;
  /** Lines shown before the text is cut. Default 4. Pass `false` to show the whole text. */
  clamp?: number | false;
  className?: string;
}

/** The brief quote block. The brand's text, never model text. */
export function Quote({ children, attribution, clamp = 4, className }: QuoteProps) {
  return (
    <figure className={cn('m-0 self-start border-l-2 border-rule-3 pl-4', className)}>
      <blockquote
        className="m-0 text-body-lg text-fg-1"
        title={typeof children === 'string' ? children : undefined}
        style={
          clamp === false
            ? undefined
            : { display: '-webkit-box', WebkitLineClamp: clamp, WebkitBoxOrient: 'vertical', overflow: 'hidden' }
        }
      >
        {children}
      </blockquote>
      {attribution ? <figcaption className="mt-1 text-label text-fg-3">{attribution}</figcaption> : null}
    </figure>
  );
}
