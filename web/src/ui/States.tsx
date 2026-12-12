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
  className?: string;
}

export function EmptyState({ title, body, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-start gap-2 py-6', className)}>
      <p className="m-0 text-h3 text-fg-1">{title}</p>
      {body ? <p className="m-0 text-body text-fg-3">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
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
      <div role="alert" className={cn('flex items-center gap-3 rounded-md bg-surface-1 px-4 py-2 shadow-lift-1', className)}>
        <CircleAlert aria-hidden="true" size={16} className="shrink-0 text-state-no" />
        <p className="m-0 min-w-0 flex-1 text-body text-fg-2">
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
    <div role="alert" className={cn('flex flex-col items-start gap-2 py-6', className)}>
      <p className="m-0 flex items-center gap-2 text-h3 text-fg-1">
        <CircleAlert aria-hidden="true" size={16} className="shrink-0 text-state-no" />
        {title}
      </p>
      {body ? <p className="m-0 text-body text-fg-3">{body}</p> : null}
      {onRetry ? (
        <Button variant="ghost" onClick={onRetry} className="mt-2">
          Retry
        </Button>
      ) : null}
    </div>
  );
}
