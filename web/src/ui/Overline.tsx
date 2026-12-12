import { createElement, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface OverlineProps {
  /** The group's name: "Brief", "Terms", "Why this fits". Written in sentence case; shown in capitals. */
  children?: ReactNode;
  /** The element. A heading level when the overline names a section. Default `p`. */
  as?: 'p' | 'span' | 'div' | 'h2' | 'h3' | 'h4' | 'legend' | 'th' | 'dt';
  /** A hairline that runs from the text to the right and fades out. */
  rule?: boolean;
  /** Something at the right end of the line: a count, a small control. */
  trailing?: ReactNode;
  className?: string;
}

/** The tool's quiet structure: an 11 px capital label in `fg-3` above each group. */
export function Overline({ children, as = 'p', rule = false, trailing, className }: OverlineProps) {
  if (!rule && !trailing) return createElement(as, { className: cn('m-0 text-micro text-fg-3', className) }, children);
  return createElement(
    as,
    { className: cn('m-0 flex items-center gap-3 text-micro text-fg-3', className) },
    <span className="shrink-0">{children}</span>,
    rule ? <span aria-hidden="true" className="rule-fade-right min-w-4 flex-1" /> : <span className="flex-1" />,
    trailing ? <span className="shrink-0 normal-case tracking-normal">{trailing}</span> : null,
  );
}
