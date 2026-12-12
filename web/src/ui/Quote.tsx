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
    <figure className={cn('relative m-0 self-start pl-3.5', className)}>
      {/* The rule on the left fades out towards the foot of the quote. */}
      <span aria-hidden="true" className="absolute inset-y-0.5 left-0 w-[2px] rounded-full bg-gradient-to-b from-rule-3 via-rule-3 to-rule-1" />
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
      {attribution ? <figcaption className="mt-1.5 text-label text-fg-3">{attribution}</figcaption> : null}
    </figure>
  );
}
