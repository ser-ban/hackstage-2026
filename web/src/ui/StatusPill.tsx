import { ArrowLeftRight, ArrowUpRight, Check, Eye, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StatusPillProps {
  status: 'sent' | 'viewed' | 'countered' | 'accepted' | 'declined';
  /** The offer's `awaiting`; null when the offer is closed. */
  awaiting: 'manager' | 'brand' | null;
  /** Who is looking; decides the wording. */
  viewer: 'manager' | 'brand';
  /** A violet dot and the word "Live" before the status word. */
  live?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

type Status = StatusPillProps['status'];

const words: Record<Status, { brand: string; manager: string }> = {
  sent: { brand: 'Sent', manager: 'New' },
  viewed: { brand: 'Viewed', manager: 'Opened' },
  countered: { brand: 'Countered', manager: 'Countered' },
  accepted: { brand: 'Accepted', manager: 'Accepted' },
  declined: { brand: 'Declined', manager: 'Declined' },
};

const looks: Record<Status, string> = {
  sent: 'text-fg-2 border border-rule-2',
  viewed: 'text-fg-2 bg-surface-3',
  countered: 'text-black bg-fg-1',
  accepted: 'text-state-ok bg-state-ok-wash',
  declined: 'text-state-no bg-state-no-wash',
};

const glyphs = { sent: ArrowUpRight, viewed: Eye, countered: ArrowLeftRight, accepted: Check, declined: X } as const;

export function StatusPill({ status, awaiting, viewer, live = false, size = 'md', className }: StatusPillProps) {
  const Glyph = glyphs[status];
  const word = words[status][viewer];
  const turn =
    awaiting === null ? null : awaiting === viewer ? 'Waiting for you' : awaiting === 'manager' ? 'Waiting for the manager' : 'Waiting for the brand';
  const full = turn ? `${word} · ${turn}` : word;
  return (
    <span
      data-status={status}
      title={size === 'sm' && turn ? full : undefined}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full',
        size === 'sm' ? 'h-6 px-2.5 text-label' : 'h-8 px-3 text-body',
        looks[status],
        className,
      )}
    >
      {live ? (
        <span className={cn('inline-flex items-center gap-1.5', status === 'countered' ? 'text-black' : 'text-match-fg')}>
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-match"
            style={{ animation: 'ui-pulse 900ms var(--ease-stage) 2' }}
          />
          Live
        </span>
      ) : null}
      <Glyph aria-hidden="true" size={size === 'sm' ? 14 : 16} />
      <span>{size === 'sm' ? word : full}</span>
    </span>
  );
}
