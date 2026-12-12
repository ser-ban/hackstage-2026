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
        'anim-rise-in flex w-full items-center gap-3 rounded-md px-4 py-3 text-body',
        tone === 'warn' ? 'bg-surface-2 text-fg-1 ring-1 ring-rule-3' : 'bg-surface-1 text-fg-2 ring-1 ring-rule-1',
        className,
      )}
    >
      <Glyph aria-hidden="true" size={18} className="shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
