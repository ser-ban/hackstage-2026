import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PaperProps {
  /** Document title. */
  title: string;
  /** Top-right block: number, date, parties. */
  meta?: ReactNode;
  /** Printed at the foot of the sheet. */
  footnote?: string;
  /** One word set large and diagonal behind the text. Decorative. */
  watermark?: string;
  children?: ReactNode;
  className?: string;
}

// Inside Paper the text, rule and money variables point at the doc set, so Money, Chip and rules stay legible.
const docVars = {
  '--fg-1': 'var(--doc-fg)',
  '--fg-2': 'var(--doc-fg)',
  '--fg-3': 'var(--doc-fg-2)',
  '--fg-4': 'var(--doc-fg-2)',
  '--rule-1': 'var(--doc-rule)',
  '--rule-2': 'var(--doc-rule)',
  '--rule-3': 'var(--doc-rule)',
  '--surface-3': 'var(--doc-band)',
  '--money': 'var(--doc-money)',
  '--money-rule': 'var(--doc-money)',
  '--focus': 'var(--doc-fg)',
} as CSSProperties;

/** The light document sheet for the contract and the invoice. The only light surface. */
export function Paper({ title, meta, footnote = 'Template. Example data.', watermark, children, className }: PaperProps) {
  return (
    <article
      data-paper=""
      className={cn(
        'relative mx-auto w-full max-w-paper overflow-hidden rounded-doc bg-doc text-doc-fg shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)]',
        className,
      )}
      style={docVars}
    >
      {watermark ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-[700] text-doc-fg"
          style={{ opacity: 0.06, fontSize: 'min(24cqw, 180px)', transform: 'rotate(-32deg)', letterSpacing: '0.08em' }}
        >
          {watermark}
        </span>
      ) : null}
      <div data-paper-body="" className="relative">
        {/* On a narrow sheet the number and the dates go under the title: side by side they ran into it. */}
        <header className="flex items-start justify-between gap-x-6 gap-y-2 max-sm:flex-col">
          <h1 className="m-0 min-w-0 text-h1 text-doc-fg">{title}</h1>
          {meta ? <div className="shrink-0 text-right text-label text-doc-fg2 max-sm:text-left">{meta}</div> : null}
        </header>
        {/* A document keeps a reading size: 15 / 24, whatever the tool around it uses. */}
        <div className="mt-7 text-[15px] leading-6 [@media(max-height:760px)]:mt-5">{children}</div>
        <p className="m-0 mt-9 border-t border-doc-rule pt-3.5 text-label text-doc-fg2 [@media(max-height:760px)]:mt-6">{footnote}</p>
      </div>
    </article>
  );
}
