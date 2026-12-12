import { cn } from '@/lib/cn';

export interface AnchorLabelProps {
  /** The profile's or offer's anchorKind, passed straight through. */
  kind: 'rate_card' | 'estimate';
  /** Compact form for cards. */
  short?: boolean;
  className?: string;
}

// Fixed text, never reworded (07-design.md section 4).
const RATE_CARD = 'Rate card, from';
const ESTIMATE = 'Estimate from public audience data. Not a quote.';
const ESTIMATE_SHORT = 'Estimate. Not a quote.';

export function AnchorLabel({ kind, short = false, className }: AnchorLabelProps) {
  if (kind === 'rate_card') {
    return <span className={cn('text-label text-fg-3', className)}>{RATE_CARD}</span>;
  }
  if (short) {
    return (
      <span className={cn('text-label text-fg-3', className)} title={ESTIMATE} aria-label={ESTIMATE}>
        {ESTIMATE_SHORT}
      </span>
    );
  }
  return <span className={cn('text-label text-fg-3', className)}>{ESTIMATE}</span>;
}
