import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange' | 'onSubmit'> {
  value: string;
  onChange: (value: string) => void;
  /** Typing stops at the limit; a counter "{n} / {max}" sits bottom-right. */
  maxLength?: number;
  /** Visible above the field, and the accessible name. */
  label: string;
  placeholder?: string;
  /** Initial height; the field grows with its content up to 10 rows, then scrolls. */
  rows?: number;
  /** Called on Cmd/Ctrl+Enter. */
  onSubmit?: () => void;
  /** `md`: 14 px text (notes). `lg`: 16 px text, for the brief as it is written. */
  size?: 'md' | 'lg';
  /** No fill and no ring: for a field that sits inside a composer panel, which draws them. */
  bare?: boolean;
  /** Keeps the label as the accessible name but does not show it. */
  hideLabel?: boolean;
  /** Does not render the counter; the page shows it elsewhere (a composer's footer bar). */
  hideCounter?: boolean;
}

/** The forwarded ref is the textarea element (for focus and selection ranges). */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { value, onChange, maxLength, label, placeholder, rows = 4, onSubmit, size = 'md', bare = false, hideLabel = false, hideCounter = false, className, id, ...rest },
  forwarded,
) {
  const auto = useId();
  const fieldId = id ?? auto;
  const ref = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(forwarded, () => ref.current as HTMLTextAreaElement, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    const line = parseFloat(cs.lineHeight) || 20;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    el.style.height = 'auto';
    const wanted = Math.max(el.scrollHeight + 2, rows * line + pad);
    el.style.height = `${Math.min(wanted, 10 * line + pad)}px`;
  }, [value, rows, size]);

  const atLimit = maxLength !== undefined && value.length >= maxLength;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className={hideLabel ? 'sr-only' : 'text-label text-fg-3'}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={fieldId}
        value={value}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(maxLength !== undefined ? e.target.value.slice(0, maxLength) : e.target.value)}
        onKeyDown={(e) => {
          if (onSubmit && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmit();
          }
        }}
        className={cn(
          'block w-full resize-none text-fg-1 placeholder:text-fg-3 disabled:cursor-not-allowed disabled:text-fg-4',
          size === 'lg' ? 'text-body-lg' : 'text-body',
          bare ? 'border-0 bg-transparent p-0 outline-none' : 'field field-area',
          !bare && size === 'lg' && 'px-3.5 py-3',
        )}
        {...rest}
      />
      {maxLength !== undefined && !hideCounter ? (
        <span className={cn('figure self-end text-[12px] font-[480] leading-4 transition-colors duration-press ease-stage', atLimit ? 'text-fg-1' : 'text-fg-3')}>
          {value.length} / {maxLength}
        </span>
      ) : null}
    </div>
  );
});
