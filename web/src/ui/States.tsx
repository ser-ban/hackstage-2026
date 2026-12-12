import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

export interface EmptyStateProps {
  /** One sentence. */
  title: string;
  body?: string;
  /** Optional single Button. */
  action?: ReactNode;
  /** Optional 16 px glyph, shown in a small well above the sentence. */
  icon?: ReactNode;
  className?: string;
}

const well =
  'inline-flex h-8 w-8 items-center justify-center rounded-md bg-tint-1 text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.06)] [&>svg]:h-4 [&>svg]:w-4';

export function EmptyState({ title, body, action, icon, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-start gap-1 py-6', className)}>
      {icon ? (
        <span aria-hidden="true" className={cn(well, 'mb-2')}>
          {icon}
        </span>
      ) : null}
      <p className="m-0 text-h3 text-fg-1">{title}</p>
      {body ? <p className="m-0 max-w-[52ch] text-label text-fg-3">{body}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

export interface ErrorStateProps {
  /** One sentence, human words, no codes. */
  title?: string;
  /** What to do. */
  body?: string;
  /** Shows a ghost button with the fixed text "Retry". */
  onRetry?: () => void;
  /** A one-line banner for a failed refetch above content that stays on screen. */
  compact?: boolean;
  className?: string;
}

export function ErrorState({ title = 'Something went wrong.', body, onRetry, compact = false, className }: ErrorStateProps) {
  if (compact) {
    return (
      <div role="alert" className={cn('lift-1 rise flex min-h-10 items-center gap-2.5 rounded-md py-1 pl-3 pr-1.5', className)}>
        <CircleAlert aria-hidden="true" size={14} className="shrink-0 text-state-no" />
        <p className="m-0 min-w-0 flex-1 text-label text-fg-2">
          {title}
          {body ? ` ${body}` : ''}
        </p>
        {onRetry ? (
          <Button variant="ghost" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <div role="alert" className={cn('flex flex-col items-start gap-1 py-6', className)}>
      <p className="m-0 flex items-center gap-2 text-h3 text-fg-1">
        <CircleAlert aria-hidden="true" size={14} className="shrink-0 text-state-no" />
        {title}
      </p>
      {body ? <p className="m-0 max-w-[52ch] text-label text-fg-3">{body}</p> : null}
      {onRetry ? (
        <Button variant="ghost" onClick={onRetry} className="mt-3">
          Retry
        </Button>
      ) : null}
    </div>
  );
}
