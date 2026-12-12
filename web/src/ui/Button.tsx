import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cn } from '@/lib/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ink' | 'ghost' | 'quiet' | 'danger';
  /** 28, 32 and 38 px high. One `lg` button per page at most. */
  size?: 'sm' | 'md' | 'lg';
  /** `tool` (default) has the control radius; `pill` is for stage pages only. */
  shape?: 'tool' | 'pill';
  /** Keeps the width, shows three pulsing dots after the label, blocks clicks. */
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Render the child element with button styling (links). */
  asChild?: boolean;
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  ink: 'btn-ink',
  ghost: 'btn-ghost',
  quiet: 'btn-quiet',
  danger: 'btn-danger',
};

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-7 px-2.5 text-[12px] leading-4',
  md: 'h-8 px-3 text-[13px] leading-[18px]',
  lg: 'h-[38px] px-4 text-[14px] leading-5',
};

const pillSizes: Record<NonNullable<ButtonProps['size']>, string> = { sm: 'px-3', md: 'px-3.5', lg: 'px-5' };

// While loading with no right icon, the side padding gives up exactly the room the dots take (14 px with their gap).
const loadingPad: Record<NonNullable<ButtonProps['shape']>, Record<NonNullable<ButtonProps['size']>, string>> = {
  tool: { sm: 'px-[3px]', md: 'px-[5px]', lg: 'px-[9px]' },
  pill: { sm: 'px-[5px]', md: 'px-[7px]', lg: 'px-[13px]' },
};

const icon = 'inline-flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-[15px] [&>svg]:w-[15px]';

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'ink', size = 'md', shape = 'tool', loading = false, iconLeft, iconRight, asChild = false, className, children, disabled, onClick, type, ...rest },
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
        'hit-44 press group inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-[560] no-underline',
        shape === 'pill' ? 'rounded-full' : size === 'sm' ? 'rounded-[8px]' : 'rounded-md',
        variants[variant],
        sizes[size],
        shape === 'pill' && pillSizes[size],
        loading && 'pointer-events-none',
        loading && !iconRight && loadingPad[shape][size],
        className,
      )}
      {...rest}
    >
      {iconLeft ? <span className={icon}>{iconLeft}</span> : null}
      <Slottable>{children}</Slottable>
      {loading ? (
        <span aria-hidden="true" className="-ml-0.5 inline-flex w-[10px] shrink-0 items-center justify-between">
          {[0, 1, 2].map((i) => (
            <span key={i} className="anim-pulse h-[2.5px] w-[2.5px] rounded-full bg-current" style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </span>
      ) : iconRight ? (
        <span className={cn(icon, 'nudge')}>{iconRight}</span>
      ) : null}
    </Comp>
  );
});
