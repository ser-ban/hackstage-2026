import type { ReactNode } from 'react';
import { Link, ScrollRestoration } from 'react-router-dom';
import { APP_NAME } from '@shared/constants';
import { cn } from '@/lib/cn';
import { useConnection } from '@/lib/connection';
import { ToastHost } from './toast';

export interface PageShellProps {
  /** Which surface; sets the top-bar label and the corner switch target. */
  area: 'brand' | 'inbox' | 'neutral';
  /** Who the viewer is, right side of the bar. */
  identity?: { name: string; detail?: string };
  /** Optional controls in the bar. */
  actions?: ReactNode;
  /** Content max width 720, 1216, or full bleed. */
  width?: 'narrow' | 'default' | 'wide';
  children?: ReactNode;
  className?: string;
}

const areaLabel = { brand: 'Brand', inbox: 'Inbox', neutral: null } as const;
const switchTo = {
  brand: { to: '/inbox', label: 'Open the inbox' },
  inbox: { to: '/brand', label: 'Open the brand side' },
  neutral: null,
} as const;
// Content 720 or 1216 px wide inside the 32 px outer margins; `wide` is full bleed.
const widths = { narrow: 'w-col-narrow', default: 'w-col-content', wide: 'w-full' } as const;

const FOOTER = 'Demo. Example roster of fictional profiles. No offer reaches a real person.';

/** The frame of every route: top bar, content column, toast host, corner switch, footer. */
export function PageShell({ area, identity, actions, width = 'default', children, className }: PageShellProps) {
  const connection = useConnection();
  const label = areaLabel[area];
  const other = switchTo[area];
  return (
    <div data-area={area} className="flex min-h-screen flex-col bg-surface-0 text-fg-1">
      <header className="sticky top-0 z-sticky flex h-14 shrink-0 items-center gap-4 border-b border-rule-1 bg-surface-1 px-4 md:px-8">
        <Link to="/" className="hit-44 inline-flex h-11 shrink-0 items-center whitespace-nowrap text-h3 text-fg-1 no-underline">
          {APP_NAME}
        </Link>
        {label ? <span className="shrink-0 whitespace-nowrap text-label text-fg-3">{label}</span> : null}
        {connection.state === 'reconnecting' ? (
          <span role="status" className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full bg-surface-3 px-3 text-label text-fg-2">
            Reconnecting.
          </span>
        ) : null}
        {/* The name and the area label never shrink or wrap; the identity gives way first, inside its own box. */}
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-4">
          {actions}
          {identity ? (
            <span
              className="hidden min-w-0 flex-col items-end leading-tight sm:flex"
              title={identity.detail ? `${identity.name}, ${identity.detail}` : identity.name}
            >
              <span className="max-w-full truncate text-label text-fg-1">{identity.name}</span>
              {/* Below 660 px only the first line. */}
              {identity.detail ? <span className="hidden max-w-full truncate text-label text-fg-3 min-[660px]:block">{identity.detail}</span> : null}
            </span>
          ) : null}
          {other ? (
            <Link
              to={other.to}
              className="hit-44 inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-rule-3 px-4 text-body text-fg-1 no-underline hover:bg-surface-2"
            >
              {other.label}
            </Link>
          ) : null}
        </div>
      </header>
      <main className={cn('mx-auto flex-1 px-4 py-8 md:px-8', widths[width], className)}>{children}</main>
      <footer className="shrink-0 px-4 pb-6 pt-2 text-label text-fg-3 md:px-8">{FOOTER}</footer>
      <ToastHost />
      <ScrollRestoration />
    </div>
  );
}
