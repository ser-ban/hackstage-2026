import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChipProps {
  tone?: 'neutral' | 'match' | 'evidence';
  icon?: ReactNode;
  /** Only with onClick: the active choice. */
  selected?: boolean;
  /** Makes it a toggle button with aria-pressed. */
  onClick?: () => void;
  size?: 'md' | 'lg';
  title?: string;
  className?: string;
  children?: ReactNode;
}

const tones = {
  neutral: 'bg-surface-3 text-fg-2',
  match: 'bg-match-wash text-match-fg',
  evidence: 'bg-transparent text-fg-2 border-rule-2',
} as const;

const sizes = { md: 'h-7 px-3 text-label', lg: 'h-9 px-4 text-body' } as const;

export function Chip({ tone = 'neutral', icon, selected = false, onClick, size = 'md', title, className, children }: ChipProps) {
  const cls = cn(
    'inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent align-middle',
    tones[tone],
    sizes[size],
    onClick && 'hit-44 cursor-pointer transition-colors duration-press ease-stage hover:border-rule-3 hover:text-fg-1 active:scale-[0.98]',
    onClick && selected && 'border-match-rule bg-match-wash text-match-fg hover:border-match-rule hover:text-match-fg',
    className,
  );
  const inner = (
    <>
      {icon ? <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">{icon}</span> : null}
      <span className="truncate">{children}</span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" aria-pressed={selected} onClick={onClick} title={title} className={cls}>
        {inner}
      </button>
    );
  }
  return (
    <span title={title} className={cls}>
      {inner}
    </span>
  );
}
