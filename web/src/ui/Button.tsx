import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cn } from '@/lib/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ink' | 'ghost' | 'quiet' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  /** Keeps the width, shows three pulsing dots after the label, blocks clicks. */
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Render the child element with button styling (links). */
  asChild?: boolean;
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  ink: 'bg-fg-1 text-black hover:bg-white',
  ghost: 'bg-transparent text-fg-1 border border-rule-3 hover:bg-surface-2',
  quiet: 'bg-transparent text-fg-2 hover:text-fg-1',
  danger: 'bg-transparent text-state-no border border-state-no hover:bg-state-no-wash',
};

// While loading with no right icon, the side padding gives up exactly the room the dots take (18 px + 8 px gap).
const loadingPad: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-[3px]',
  md: 'px-[7px]',
  lg: 'px-[15px]',
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  // 36 px tall with a 44 px hit area; the label is 16 px, the least for an action read on stage.
  sm: 'h-9 px-4 text-body',
  md: 'h-11 px-5 text-body',
  lg: 'h-[52px] px-7 text-body-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'ink', size = 'md', loading = false, iconLeft, iconRight, asChild = false, className, children, disabled, onClick, type, ...rest },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
      disabled={asChild ? undefined : disabled}
      aria-disabled={disabled || loading || undefined}
      aria-busy={loading || undefined}
      data-variant={variant}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cn(
        'hit-44 inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-[560] no-underline',
        'transition-[background-color,border-color,color,transform] duration-press ease-stage active:scale-[0.98]',
        'disabled:pointer-events-none disabled:border-transparent disabled:bg-surface-3 disabled:text-fg-4',
        variants[variant],
        sizes[size],
        loading && 'pointer-events-none',
        loading && !iconRight && loadingPad[size],
        className,
      )}
      {...rest}
    >
      {iconLeft ? <span className="inline-flex h-[18px] w-[18px] items-center justify-center">{iconLeft}</span> : null}
      <Slottable>{children}</Slottable>
      {loading ? (
        <span aria-hidden="true" className="inline-flex w-[18px] shrink-0 items-center justify-between">
          {[0, 1, 2].map((i) => (
            <span key={i} className="anim-pulse h-1 w-1 rounded-full bg-current" style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </span>
      ) : iconRight ? (
        <span className="inline-flex h-[18px] w-[18px] items-center justify-center">{iconRight}</span>
      ) : null}
    </Comp>
  );
});
