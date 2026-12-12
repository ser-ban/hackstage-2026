import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, ScrollRestoration, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { APP_NAME } from '@shared/constants';
import { cn } from '@/lib/cn';
import { useConnection } from '@/lib/connection';
import { Avatar } from './Avatar';
import { SLIDE, SLIDE_NONE } from './Tabs';
import { ToastHost } from './toast';

export interface PageShellProps {
  /** Which surface; marks the active cell of the top navigation. */
  area: 'brand' | 'inbox' | 'neutral';
  /** Who the viewer is, right side of the bar. */
  identity?: { name: string; detail?: string };
  /** Optional controls in the bar. */
  actions?: ReactNode;
  /** Content max width 720, 1120, or full bleed. */
  width?: 'narrow' | 'default' | 'wide';
  /**
   * `tool` (default) for working pages. `stage` for `/`, the composer before a brief is sent and
   * the studio header.
   */
  register?: 'stage' | 'tool';
  /** Default true: the one-line demo note under the page. `false` on `/`, where Miriam took it out. */
  footer?: boolean;
  children?: ReactNode;
  className?: string;
}

const AREAS = [
  { key: 'brand', to: '/brand', label: 'Brand' },
  { key: 'inbox', to: '/inbox', label: 'Inbox' },
  { key: 'studio', to: '/studio', label: 'Studio' },
] as const;

// Content 720 or 1120 px wide inside the 32 px outer margins; `wide` is full bleed.
const widths = { narrow: 'w-col-narrow', default: 'w-col-content', wide: 'w-full' } as const;

const FOOTER = 'Demo. Example roster of fictional profiles. No offer reaches a real person.';

// The bar shows the first word of the product name; the style sets it in capitals, as it does the labels below.
const SHORT_NAME = APP_NAME.split(' ')[0];
const BAR = { cta: 'Write a brief', menu: 'Menu', live: 'Live', reconnecting: 'Reconnecting.' } as const;

/** The mark: a lyre whose strings are data bars. The frame is white, the strings carry the accent. */
function Mark() {
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none" className="shrink-0">
      <path d="M4 3v22h20V3" stroke="var(--nav-fg-strong)" strokeWidth="3" strokeLinecap="square" />
      <path d="M10 13v8M14 7v14M18 10v11" stroke="var(--accent)" strokeWidth="3" strokeLinecap="square" />
    </svg>
  );
}

/**
 * The frame of every route: the top navigation, the content column, the toast host, the footer.
 *
 * The navigation is a bar of full-height square cells (docs/07-design.md, "Top navigation"): the
 * mark and name, the three areas, who is acting, the connection, the call to action. Under 720 px
 * the areas move into a list under the bar, opened by the menu cell.
 */
export function PageShell({ area, identity, actions, width = 'default', register = 'tool', footer = true, children, className }: PageShellProps) {
  const connection = useConnection();
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const active = area !== 'neutral' ? area : pathname.startsWith('/studio') ? 'studio' : null;
  const reconnecting = connection.state === 'reconnecting';

  // The list is open only on the page where it was opened: a route change closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === pathname;
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpenAt(null);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div data-area={area} data-register={register} className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-surface-0 text-fg-1">
      {/* Behind everything on stage pages: the dot grid. */}
      {register === 'stage' ? <div aria-hidden="true" className="tex-dots" /> : null}

      <header className="nav-bar">
        <nav aria-label="Main" className="flex min-w-0 flex-1 items-stretch">
          <Link to="/" className="nav-cell nav-logo">
            <Mark />
            <span className="nav-wordmark">{SHORT_NAME}</span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="nav-cell nav-menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setOpenAt(menuOpen ? null : pathname)}
          >
            {BAR.menu}
          </button>
          <div id={menuId} className="nav-links" data-open={menuOpen}>
{AREAS.map((item) => {
              const current = item.key === active;
              return (
                <Link key={item.key} to={item.to} aria-current={current ? 'page' : undefined} className="nav-cell" onClick={() => setOpenAt(null)}>
                  {/* One edge for the whole bar: it slides from the old cell to the new one, also across a route change. */}
                  {current ? <motion.span layoutId="nav-edge" aria-hidden="true" transition={reduced ? SLIDE_NONE : SLIDE} className="nav-edge" /> : null}
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* The rest of the bar: who is acting. It gives way first, inside its own box. */}
          <div className="nav-fill">
            {actions}
            {identity ? (
              <span className="nav-identity" title={identity.detail ? `${identity.name}, ${identity.detail}` : identity.name}>
                <Avatar id={identity.name} name={identity.name} size="xs" />
                <span className="hidden min-w-0 flex-col lg:flex">
                  <span className="max-w-[220px] truncate text-[12px] font-[560] leading-[15px] text-fg-1">{identity.name}</span>
                  {identity.detail ? <span className="max-w-[220px] truncate text-[12px] font-[420] leading-[15px] text-fg-3">{identity.detail}</span> : null}
                </span>
              </span>
            ) : null}
          </div>

          {/* The connection: a green square while the polls answer, grey and pulsing while they do not. */}
          <span role="status" data-connection={connection.state} className="nav-status">
            <span aria-hidden="true" className={cn('nav-square', reconnecting && 'anim-pulse')} />
            <span className="nav-status-word">{reconnecting ? BAR.reconnecting : BAR.live}</span>
          </span>

          <Link to="/brand" className="nav-cta">
            {BAR.cta}
          </Link>
        </nav>
      </header>

      <main className={cn('route-in relative mx-auto flex-1 px-4 pb-10 pt-7 md:px-8', widths[width], className)}>{children}</main>

      {footer ? (
        <footer className={cn('relative mx-auto shrink-0 px-4 md:px-8', width === 'wide' ? 'w-full' : 'w-col-content')}>
          <div aria-hidden="true" className="rule-fade" />
          <p className="m-0 py-4 text-[12px] font-[420] leading-4 text-fg-3">{FOOTER}</p>
        </footer>
      ) : null}

      <div aria-hidden="true" className="tex-grain" />
      <ToastHost />
      <ScrollRestoration />
    </div>
  );
}
