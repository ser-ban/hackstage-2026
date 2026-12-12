import { cn } from '@/lib';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The visible label; also the accessible name. */
  label: string;
  disabled?: boolean;
  className?: string;
}

/**
 * An on/off switch. Local to the content feature until `@/ui` has one (request on the lead
 * board). On is the active choice, so the track is the accent and the knob on it is dark. Drawn 28 px high; the hit area is 44.
 */
export function Switch({ checked, onChange, label, disabled = false, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'hit-44 press group inline-flex h-7 shrink-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-[8px] border-0 bg-transparent px-1.5 text-left text-[12px] font-[520] leading-4',
        checked ? 'text-fg-1' : 'text-fg-3 hover:text-fg-1',
        'hover:bg-tint-1 disabled:cursor-default disabled:opacity-60',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative h-4 w-7 shrink-0 rounded-full transition-[background-color,box-shadow] duration-quick ease-stage',
          checked ? 'bg-match shadow-[inset_0_0_0_1px_var(--match-rule),inset_0_1px_0_rgba(255,255,255,0.18)]' : 'bg-tint-3 shadow-[inset_0_0_0_1px_var(--rule-2)]',
        )}
      >
        <span
          className={cn(
            'absolute left-0.5 top-0.5 h-3 w-3 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.6)] transition-[transform,background-color] duration-quick ease-stage',
            checked ? 'translate-x-3 bg-on-accent' : 'bg-fg-1',
          )}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
