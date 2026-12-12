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
            'lift-3 fixed z-sheet flex flex-col text-fg-1 outline-none will-change-transform',
            'inset-x-0 bottom-0 max-h-[90vh] rounded-t-lg',
            side === 'right' &&
              (width === 'lg'
                ? 'sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[640px] sm:max-w-full sm:rounded-none sm:rounded-l-lg'
                : 'sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[480px] sm:max-w-full sm:rounded-none sm:rounded-l-lg'),
            className,
          )}
        >
          <header className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
            <div className="min-w-0">
              <RadixDialog.Title className="m-0 text-h2 text-fg-1">{title}</RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="m-0 mt-1 text-body text-fg-3">{description}</RadixDialog.Description>
              ) : (
                <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close
              aria-label="Close"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-fg-2 hover:bg-surface-3 hover:text-fg-1"
            >
              <X aria-hidden="true" size={18} />
            </RadixDialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
          {footer ? <footer className="sticky bottom-0 border-t border-rule-2 bg-surface-2 px-6 py-4">{footer}</footer> : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
