import { useRef } from 'react';
import { ArrowLeftRight, ArrowUpRight, Check, Eye, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StatusPillProps {
  status: 'sent' | 'viewed' | 'countered' | 'accepted' | 'declined';
  /** The offer's `awaiting`; null when the offer is closed. */
  awaiting: 'manager' | 'brand' | null;
  /** Who is looking; decides the wording. */
  viewer: 'manager' | 'brand';
  /** A dot and the word "Live" before the status word, in the tag's own ink. */
  live?: boolean;
  /** 20 px or 24 px high, 12 px text. */
  size?: 'sm' | 'md';
  /**
   * Who answers on the talent side, for the brand's wording of the turn: an independent has no
   * manager, so the pill reads "Waiting for the creator". Default `manager`.
   */
  counterpart?: 'manager' | 'creator';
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
  sent: 'text-fg-2 border-rule-2',
  viewed: 'text-fg-2 border-rule-1',
  countered: 'text-black bg-fg-1',
  accepted: 'text-state-ok border-state-ok-rule',
  declined: 'text-state-no border-state-no-rule',
};

const glyphs = { sent: ArrowUpRight, viewed: Eye, countered: ArrowLeftRight, accepted: Check, declined: X } as const;

export function StatusPill({ status, awaiting, viewer, live = false, size = 'md', counterpart = 'manager', className }: StatusPillProps) {
  const Glyph = glyphs[status];
  const word = words[status][viewer];
  const turn =
    awaiting === null ? null : awaiting === viewer ? 'Waiting for you' : awaiting === 'manager' ? (counterpart === 'creator' ? 'Waiting for the creator' : 'Waiting for the manager') : 'Waiting for the brand';
  const full = turn ? `${word} · ${turn}` : word;
  // A status that changes while the pill is on screen pops in; the first one is simply there.
  // Decided against the status seen at mount, so a re-render with the same status never replays the pop.
  const first = useRef(status);
  const changed = useRef(false);
  if (status !== first.current) changed.current = true;
  return (
    <span
      key={status}
      data-status={status}
      title={size === 'sm' && turn ? full : undefined}
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-transparent text-[11px] font-[700] uppercase leading-4 tracking-[0.06em] transition-colors duration-press ease-stage',
        size === 'sm' ? 'h-5 px-2' : 'h-6 px-2.5',
        looks[status],
        changed.current && 'pop',
        className,
      )}
    >
      {live ? (
        <span className={cn('inline-flex items-center gap-1.5 pr-0.5', status === 'countered' ? 'text-black' : 'text-fg-1')}>
          <span aria-hidden="true" className="relative inline-flex h-1.5 w-1.5">
            <span className="anim-pulse-twice absolute -inset-[3px] rounded-full bg-current opacity-20" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-current" />
          </span>
          Live
        </span>
      ) : null}
      <Glyph aria-hidden="true" size={12} strokeWidth={2.2} />
      <span>{size === 'sm' ? word : full}</span>
    </span>
  );
}
