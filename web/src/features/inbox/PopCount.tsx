import { useRef } from 'react';
import { cn } from '@/lib';

/** A count that pops when it changes while it is on screen; the first one is simply there. */
export function PopCount({ value, className }: { value: number; className?: string }) {
  const first = useRef(value);
  const changed = useRef(false);
  if (value !== first.current) changed.current = true;
  return (
    <span key={value} className={cn('figure inline-block', changed.current && 'pop', className)}>
      {value}
    </span>
  );
}
