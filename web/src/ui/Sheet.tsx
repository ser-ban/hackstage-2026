import type { ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useOpener } from './use-opener';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The accessible name and the visible h2. */
  title: string;
  description?: string;
  /** Under 560 px wide it is always bottom. */
  side?: 'right' | 'bottom';
  width?: 'md' | 'lg';
  /** Sticky action bar; the primary button lives here. */
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** The close control of Sheet and Dialog. */
export const closeButton =
  'press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-fg-3 hover:bg-tint-2 hover:text-fg-1';

/** The drawer. Radix dialog underneath: focus trapped and restored, Esc closes. */
export function Sheet({ open, onOpenChange, title, description, side = 'right', width = 'md', footer, children, className }: SheetProps) {
  const restoreFocus = useOpener(open);
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay data-ui="scrim" className="fixed inset-0 z-scrim bg-scrim" />
        <RadixDialog.Content
          data-ui="sheet"
          onCloseAutoFocus={restoreFocus}
          data-side={side}
          className={cn(
            'lift-3 fixed z-sheet flex flex-col text-fg-1 outline-none',
            'inset-x-0 bottom-0 max-h-[90vh] rounded-t-lg',
            // From 560 px the drawer floats 8 px inside the window, so its ring and radius read on all sides.
            side === 'right' &&
              (width === 'lg'
                ? 'sm:inset-y-2 sm:left-auto sm:right-2 sm:max-h-none sm:w-[600px] sm:max-w-[calc(100%-16px)] sm:rounded-lg'
                : 'sm:inset-y-2 sm:left-auto sm:right-2 sm:max-h-none sm:w-[440px] sm:max-w-[calc(100%-16px)] sm:rounded-lg'),
            className,
          )}
        >
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-rule-1 px-5 pb-3.5 pt-4">
            <div className="min-w-0">
              <RadixDialog.Title className="m-0 text-h2 text-fg-1">{title}</RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="m-0 mt-0.5 text-label text-fg-3">{description}</RadixDialog.Description>
              ) : (
                <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close aria-label="Close" className={cn(closeButton, '-mr-1.5 -mt-0.5')}>
              <X aria-hidden="true" size={15} />
            </RadixDialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer ? (
            <footer className="sticky bottom-0 shrink-0 rounded-b-lg border-t border-rule-1 bg-surface-1 px-5 py-3.5 max-sm:rounded-none">{footer}</footer>
          ) : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
