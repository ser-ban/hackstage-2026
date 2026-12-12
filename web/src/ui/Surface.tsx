import { createElement, forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  level?: 1 | 2 | 3;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Hover raises the ring; cursor pointer. */
  interactive?: boolean;
  /** The active choice: violet ring and wash. */
  selected?: boolean;
  as?: keyof JSX.IntrinsicElements;
}

const levels = {
  1: 'bg-surface-1 shadow-lift-1',
  2: 'bg-surface-2 shadow-lift-2',
  3: 'bg-surface-2 shadow-lift-3',
} as const;

const paddings = { none: 'p-0', sm: 'p-3', md: 'p-5', lg: 'p-8' } as const;

export const Surface = forwardRef<HTMLElement, SurfaceProps>(function Surface(
  { level = 1, padding = 'md', interactive = false, selected = false, as = 'div', className, style, ...rest },
  ref,
) {
  return createElement(as, {
    ref,
    'data-level': level,
    'data-selected': selected || undefined,
    className: cn(
      'rounded-md transition-shadow duration-press ease-stage',
      levels[level],
      paddings[padding],
      interactive && 'cursor-pointer hover:ring-1 hover:ring-rule-3',
      selected && 'ring-1 ring-match-rule',
      className,
    ),
    style: selected ? { backgroundImage: 'linear-gradient(var(--match-wash), var(--match-wash))', ...style } : style,
    ...rest,
  });
});
