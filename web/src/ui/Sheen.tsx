import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SheenProps {
  /** Words that describe work in progress: "Reading the brief". */
  children?: ReactNode;
  className?: string;
}

/**
 * Text that a band of light crosses every 1.8 s while work is in progress. The text is read once:
 * the lit copy is hidden from assistive technology. Still under reduced motion.
 */
export function Sheen({ children, className }: SheenProps) {
  return (
    <span className={cn('sheen', className)}>
      <span>{children}</span>
      <span aria-hidden="true" className="sheen-band">
        <span className="sheen-copy">{children}</span>
      </span>
    </span>
  );
}
