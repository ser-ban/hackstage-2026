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
 * board). On is the active choice, so the track is violet.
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
        'group inline-flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent p-0 text-left text-body-lg text-fg-1',
        'disabled:cursor-default disabled:opacity-60',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full ring-1 transition-colors duration-press ease-stage',
          checked ? 'bg-match ring-match-rule' : 'bg-surface-3 ring-rule-3',
        )}
      >
        <span
          className={cn(
            'absolute left-1 top-1 h-5 w-5 rounded-full bg-fg-1 transition-transform duration-press ease-stage',
            checked && 'translate-x-5',
          )}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
