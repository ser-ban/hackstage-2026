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
}

/** The forwarded ref is the textarea element (for focus and selection ranges). */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { value, onChange, maxLength, label, placeholder, rows = 4, onSubmit, className, id, ...rest },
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
    const line = parseFloat(cs.lineHeight) || 28;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    el.style.height = 'auto';
    const wanted = Math.max(el.scrollHeight + 2, rows * line + pad);
    el.style.height = `${Math.min(wanted, 10 * line + pad)}px`;
  }, [value, rows]);

  const atLimit = maxLength !== undefined && value.length >= maxLength;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={fieldId} className="text-label text-fg-3">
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
        className="block w-full resize-none rounded-sm border border-rule-2 bg-surface-3 p-4 text-body-lg text-fg-1 transition-colors duration-press ease-stage placeholder:text-fg-3 hover:border-rule-3 focus:border-rule-3 disabled:cursor-not-allowed disabled:text-fg-4 disabled:hover:border-rule-2"
        {...rest}
      />
      {maxLength !== undefined ? (
        <span className={cn('tabular self-end text-label', atLimit ? 'text-fg-1' : 'text-fg-3')}>
          {value.length} / {maxLength}
        </span>
      ) : null}
    </div>
  );
});
