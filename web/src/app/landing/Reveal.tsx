import { createElement, type ReactNode } from 'react';
import { cn } from '@/lib';
import { useReveal, type RevealState } from './use-reveal';

export interface RevealProps {
  as?: keyof JSX.IntrinsicElements;
  /** `children` (default): the direct children settle in, in order. `self`: the element itself settles. */
  mode?: 'children' | 'self';
  className?: string;
  /** Plain children, or a function of the state for a child that plays its own entrance (a ring, a bar). */
  children?: ReactNode | ((state: RevealState) => ReactNode);
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  role?: string;
}

/**
 * A block whose contents settle in once when it reaches the viewport, with the shared classes
 * `settle` and `settle-item` (docs/07-design.md section 8). At rest it is plain markup, fully
 * visible; the class is only added at the moment of the entrance.
 */
export function Reveal({ as = 'div', mode = 'children', className, children, ...rest }: RevealProps) {
  const { ref, state } = useReveal<HTMLElement>();
  return createElement(
    as,
    { ref, 'data-reveal': state, className: cn(state === 'in' && (mode === 'self' ? 'settle-item' : 'settle'), className), ...rest },
    typeof children === 'function' ? children(state) : children,
  );
}
