import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export interface StepRailStep {
  key: string;
  label: string;
  /**
   * `done`: behind the visitor, ticked. `current`: where they are, in ink with the gold marker.
   * `next`: can be reached now. `later`: not yet, dim.
   */
  state: 'done' | 'current' | 'next' | 'later';
  /** Where the step leads. A step with a path is a link; the current one never is. */
  to?: string;
  /** With `current`: the step is also finished (the last one of a flow), so it carries the tick. */
  finished?: boolean;
}

export interface StepRailProps {
  /** Required accessible name of the rail: whose steps these are. */
  label: string;
  steps: StepRailStep[];
  className?: string;
}

const cell =
  'relative inline-flex h-full items-center gap-2 whitespace-nowrap border-r border-[var(--nav-rule)] px-5 text-[11px] font-[700] uppercase leading-none tracking-[0.08em] no-underline [@media(max-height:800px)]:px-4';
const tone = {
  done: 'text-[var(--nav-fg)]',
  current: 'bg-[var(--nav-active)] text-[var(--nav-fg-strong)]',
  next: 'text-[var(--nav-fg)]',
  later: 'text-fg-4',
} as const;
// A step that leads somewhere answers the pointer, a press and the keyboard like a cell of the bar above it.
const live =
  'cursor-pointer outline outline-2 -outline-offset-2 outline-transparent transition-[scale,background-color,color,outline-color] duration-quick ease-stage hover:bg-[var(--nav-hover)] hover:text-[var(--nav-fg-strong)] focus-visible:outline-accent active:scale-[0.97] active:bg-[var(--nav-pressed)] motion-reduce:active:scale-100';

function Marker({ step }: { step: StepRailStep }) {
  if (step.state === 'done' || step.finished) {
    return <Check aria-hidden="true" size={12} strokeWidth={2.6} className={cn('shrink-0', step.state === 'current' ? 'text-accent' : 'text-fg-3')} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'h-1.5 w-1.5 shrink-0',
        step.state === 'current' ? 'bg-accent' : step.state === 'next' ? 'shadow-[inset_0_0_0_1px_var(--fg-3)]' : 'shadow-[inset_0_0_0_1px_var(--rule-3)]',
      )}
    />
  );
}

/**
 * Where a visitor is in a flow and what comes next: one thin row of square cells under the
 * navigation, in the bar's own language. The current step is in ink with the gold marker, the
 * steps behind are ticked, the steps ahead are dim. Under 720 px only the current step keeps its word.
 */
export function StepRail({ label, steps, className }: StepRailProps) {
  return (
    <nav
      aria-label={label}
      data-step-rail=""
      className={cn('h-[var(--rail-h,36px)] overflow-x-auto overflow-y-hidden border-b border-[var(--nav-rule)] bg-[var(--nav-bg)] [scrollbar-width:none]', className)}
    >
      <ol className="m-0 flex h-full list-none items-stretch p-0">
        {steps.map((step) => {
          const inner = (
            <>
              <Marker step={step} />
              <span className={step.state === 'current' ? undefined : 'max-[719px]:sr-only'}>{step.label}</span>
            </>
          );
          const current = step.state === 'current';
          return (
            <li key={step.key} className="flex" data-step={step.key} data-state={step.state}>
              {step.to && !current ? (
                <Link to={step.to} className={cn(cell, tone[step.state], live)}>
                  {inner}
                </Link>
              ) : (
                <span aria-current={current ? 'step' : undefined} className={cn(cell, tone[step.state])}>
                  {inner}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
