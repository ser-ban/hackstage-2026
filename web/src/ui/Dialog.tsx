import type { ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { closeButton } from './Sheet';
import { useOpener } from './use-opener';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
  /** 400 or 720 px wide, never wider than the window minus 48 px; the body scrolls. */
  size?: 'sm' | 'md';
  className?: string;
}

/** A short confirmation, a single decision, or one document preview. */
export function Dialog({ open, onOpenChange, title, description, footer, children, size = 'sm', className }: DialogProps) {
  const restoreFocus = useOpener(open);
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay data-ui="scrim" className="fixed inset-0 z-scrim bg-scrim" />
        <RadixDialog.Content
          data-ui="dialog"
          onCloseAutoFocus={restoreFocus}
          data-size={size}
          className={cn(
            // Centred by margins, not by a transform, so the entrance can animate transform.
            // In a window up to 760 px high the dialog stands 12 px from the edges, not 24: a document of one page then fits without a scroll range of a few pixels.
            'lift-3 fixed inset-0 z-dialog m-auto flex h-fit max-h-[calc(100vh-48px)] flex-col rounded-lg text-fg-1 outline-none [@media(max-height:760px)]:max-h-[calc(100vh-24px)]',
            className,
          )}
          style={{ width: `min(${size === 'md' ? 720 : 400}px, calc(100vw - 48px))` }}
        >
          <header className="flex shrink-0 items-start justify-between gap-4 px-5 pb-3 pt-4">
            <div className="min-w-0">
              <RadixDialog.Title className="m-0 text-h2 text-fg-1">{title}</RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="m-0 mt-1 text-label text-fg-3">{description}</RadixDialog.Description>
              ) : (
                <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close aria-label="Close" className={cn(closeButton, '-mr-1.5 -mt-0.5')}>
              <X aria-hidden="true" size={15} />
            </RadixDialog.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-1">{children}</div>
          {footer ? <footer className="shrink-0 rounded-b-lg border-t border-rule-1 bg-surface-1 px-5 py-3">{footer}</footer> : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
