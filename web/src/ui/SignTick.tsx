import { cn } from '@/lib/cn';

export interface SignTickProps {
  /** Px. Default 16. */
  size?: number;
  className?: string;
}

/** The tick that draws itself when an offer is accepted (380 ms). Decorative; the status word says it. Colour from `currentColor`. */
export function SignTick({ size = 16, className }: SignTickProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" className={cn('shrink-0', className)}>
      <path className="tick-draw" pathLength={1} d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
