import { createElement, forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface StaggerProps extends HTMLAttributes<HTMLElement> {
  /** The element. Default `div`. */
  as?: keyof JSX.IntrinsicElements;
  /** Transform only, no fade: for content that replaces a skeleton and must be visible from the first frame. */
  solid?: boolean;
}

/**
 * `settle`: the direct children ease the last 6 px into place in order, 40 ms apart, 8 steps at
 * most. It is the class `settle` on the element, so the layout classes go on this element too.
 */
export const Stagger = forwardRef<HTMLElement, StaggerProps>(function Stagger({ as = 'div', solid = false, className, ...rest }, ref) {
  return createElement(as, { ref, 'data-solid': solid || undefined, className: cn('settle', className), ...rest });
});
