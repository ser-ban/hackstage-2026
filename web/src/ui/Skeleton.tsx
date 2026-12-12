import { cn } from '@/lib/cn';

export interface SkeletonProps {
  shape?: 'line' | 'block' | 'circle';
  width?: number | string;
  height?: number | string;
  /** For `line`: stack this many, the last one at 60% width. */
  lines?: number;
  className?: string;
}

const pulse = { animation: 'ui-pulse 900ms ease-in-out infinite' } as const;

/** The loading look. Spinners do not exist in this app. */
export function Skeleton({ shape = 'line', width, height, lines, className }: SkeletonProps) {
  if (shape === 'line' && lines && lines > 1) {
    return (
      <span aria-hidden="true" className={cn('flex flex-col gap-2', className)} style={{ width: width ?? '100%' }}>
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className="block rounded-sm bg-surface-3"
            style={{ ...pulse, width: i === lines - 1 ? '60%' : '100%', height: height ?? '1em' }}
          />
        ))}
      </span>
    );
  }
  const base =
    shape === 'circle'
      ? { width: width ?? 40, height: height ?? width ?? 40 }
      : shape === 'block'
        ? { width: width ?? '100%', height: height ?? 120 }
        : { width: width ?? '100%', height: height ?? '1em' };
  return (
    <span
      aria-hidden="true"
      className={cn('block bg-surface-3', shape === 'circle' ? 'rounded-full' : shape === 'block' ? 'rounded-md' : 'rounded-sm', className)}
      style={{ ...pulse, ...base }}
    />
  );
}
