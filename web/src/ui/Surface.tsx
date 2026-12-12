import { createElement, forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { usePointerLight } from './use-pointer-light';

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  level?: 1 | 2 | 3;
  /** 0, 12, 16 and 20 px. `lg` is for a hero panel. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Hover raises the fill, the ring and the shadow; gives a little under the pointer (0.99). */
  interactive?: boolean;
  /** The active choice: accent ring and wash. */
  selected?: boolean;
  /** Pointer light: a soft wash and a lit edge that follow the pointer. For clickable cards. */
  light?: boolean;
  as?: keyof JSX.IntrinsicElements;
}

const levels = { 1: 'lift-1', 2: 'lift-2', 3: 'lift-3' } as const;
const paddings = { none: 'p-0', sm: 'p-3', md: 'p-4', lg: 'p-5' } as const;
// One step up from the level's own fill.
const hoverFill = { 1: 'hover:bg-surface-2', 2: 'hover:bg-surface-3', 3: 'hover:bg-surface-3' } as const;

export const Surface = forwardRef<HTMLElement, SurfaceProps>(function Surface(
  { level = 1, padding = 'md', interactive = false, selected = false, light = false, as = 'div', className, style, onPointerMove, ...rest },
  ref,
) {
  const track = usePointerLight();
  return createElement(as, {
    ref,
    'data-level': level,
    'data-selected': selected || undefined,
    className: cn(
      'rounded-md text-fg-1',
      levels[level],
      paddings[padding],
      light && 'light-card',
      interactive ? 'press press-soft cursor-pointer' : 'transition-shadow duration-quick ease-stage',
      interactive && !selected && 'hover:[--lift-ring:var(--rule-3)]',
      interactive && !selected && hoverFill[level],
      selected && '[--lift-ring:var(--match-rule)]',
      className,
    ),
    style: selected ? { backgroundImage: 'linear-gradient(var(--match-wash), var(--match-wash))', ...style } : style,
    onPointerMove: light
      ? (e: React.PointerEvent<HTMLElement>) => {
          track.onPointerMove(e);
          onPointerMove?.(e);
        }
      : onPointerMove,
    ...rest,
  });
});

export type LightCardProps = Omit<SurfaceProps, 'light'>;

/** A clickable card with pointer light: `Surface` at level 2, interactive, lit. */
export const LightCard = forwardRef<HTMLElement, LightCardProps>(function LightCard({ level = 2, interactive = true, ...rest }, ref) {
  return <Surface ref={ref} level={level} interactive={interactive} light {...rest} />;
});
