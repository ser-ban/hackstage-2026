import type { ReactNode } from 'react';
import { Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface BannerProps {
  tone: 'info' | 'warn';
  /** Optional single ghost Button at the right. */
  action?: ReactNode;
  /** One or two sentences. */
  children?: ReactNode;
  className?: string;
}

/** A notice that belongs to the whole view. Neutral ink in both tones. */
export function Banner({ tone, action, children, className }: BannerProps) {
  const Glyph = tone === 'warn' ? TriangleAlert : Info;
  return (
    <div
      role="status"
      data-tone={tone}
      className={cn(
        'rise flex min-h-10 w-full items-center gap-2.5 rounded-md py-1.5 pl-3 pr-1.5 text-label',
        tone === 'warn' ? 'lift-2 text-fg-1 [--lift-ring:var(--rule-3)]' : 'lift-1 text-fg-2',
        className,
      )}
    >
      <Glyph aria-hidden="true" size={14} className={cn('shrink-0', tone === 'warn' ? 'text-fg-1' : 'text-fg-3')} />
      <div className="min-w-0 flex-1 py-1 pr-1.5">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
