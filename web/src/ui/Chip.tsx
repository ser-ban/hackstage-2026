import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChipProps {
  tone?: 'neutral' | 'match' | 'evidence';
  icon?: ReactNode;
  /** Only with onClick: the active choice. */
  selected?: boolean;
  /** Makes it a toggle button with aria-pressed. */
  onClick?: () => void;
  /** 24 px with 12 px text; 28 px with 13 px text. */
  size?: 'md' | 'lg';
  title?: string;
  className?: string;
  children?: ReactNode;
}

const tones = {
  neutral: 'bg-tint-2 text-fg-2 border-rule-1',
  match: 'bg-match-wash text-match-fg border-transparent',
  evidence: 'bg-transparent text-fg-2 border-rule-2',
} as const;

const sizes = { md: 'h-6 px-2 text-[12px] leading-4', lg: 'h-7 px-2.5 text-[13px] leading-[18px]' } as const;

export function Chip({ tone = 'neutral', icon, selected = false, onClick, size = 'md', title, className, children }: ChipProps) {
  const cls = cn(
    'inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-sm border align-middle font-[480]',
    tones[tone],
    sizes[size],
    onClick && 'hit-44 press cursor-pointer hover:border-rule-3 hover:bg-tint-3 hover:text-fg-1 active:bg-tint-1',
    onClick && selected && 'border-match-rule bg-match-wash text-match-fg hover:border-match-rule hover:bg-match-wash hover:text-match-fg',
    className,
  );
  const inner = (
    <>
      {icon ? <span className="inline-flex h-3 w-3 shrink-0 items-center justify-center [&>svg]:h-3 [&>svg]:w-3">{icon}</span> : null}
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
