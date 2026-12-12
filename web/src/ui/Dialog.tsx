import type { ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children?: ReactNode;
  /** 420 or 720 px wide, never wider than the window minus 48 px; the body scrolls. */
  size?: 'sm' | 'md';
  className?: string;
}

/** A short confirmation, a single decision, or one document preview. */
export function Dialog({ open, onOpenChange, title, description, footer, children, size = 'sm', className }: DialogProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-scrim bg-scrim" />
        <RadixDialog.Content
          data-size={size}
          className={cn(
            'fixed left-1/2 top-1/2 z-dialog flex max-h-[calc(100vh-48px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg bg-surface-2 shadow-lift-3 outline-none',
            className,
          )}
          style={{ width: `min(${size === 'md' ? 720 : 420}px, calc(100vw - 48px))` }}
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
          {footer ? <footer className="border-t border-rule-2 px-6 py-4">{footer}</footer> : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
