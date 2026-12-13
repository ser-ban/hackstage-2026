import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, ScrollRestoration, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { APP_NAME } from '@shared/constants';
import { cn } from '@/lib/cn';
import { useCampaignStore } from '@/lib/campaign-store';
import { useConnection } from '@/lib/connection';
import { Avatar } from './Avatar';
import { SLIDE, SLIDE_NONE } from './Tabs';
import { ToastHost } from './toast';

export interface PageShellProps {
  /** Which surface; marks the active cell of the top navigation. */
  area: 'brand' | 'inbox' | 'neutral';
  /** Who the viewer is, right side of the bar. */
  identity?: { name: string; detail?: string; /** The profile's id, where the viewer is a profile: the bar then shows the picture every other screen shows for it. */ id?: string };
  /** Optional controls in the bar. */
  actions?: ReactNode;
  /** Content max width 720, 1680, or full bleed. */
  width?: 'narrow' | 'default' | 'wide';
  /**
   * `tool` (default) for working pages. `stage` for `/`, the composer before a brief is sent and
   * the studio header.
   */
  register?: 'stage' | 'tool';
  /** A step rail (`StepRail`) for a page that is part of a flow. It stays under the bar; the page below is told its height. */
  rail?: ReactNode;
  children?: ReactNode;
  className?: string;
}

const AREAS = [
  { key: 'brand', to: '/brand', label: 'Brand' },
  { key: 'inbox', to: '/inbox', label: 'Inbox' },
  { key: 'studio', to: '/studio', label: 'Studio' },
] as const;

// Content 720 px wide, or the window's width up to 1680 px, inside the 32 px outer margins; `wide` is full bleed.
const widths = { narrow: 'w-col-narrow', default: 'w-col-content', wide: 'w-full' } as const;

// The bar shows the first word of the product name; the style sets it in capitals, as it does the labels below.
const SHORT_NAME = APP_NAME.split(' ')[0];
const BAR = { cta: 'Write a brief', menu: 'Menu', live: 'Live', reconnecting: 'Reconnecting.' } as const;

// The mark: twelve dots on a ring, from faint at the top to full after one turn clockwise. Drawn
// from the logo Miriam supplied on 12 Dec (lyren-logo-dots-gold-on-black.svg): the same ring, the
// same dot size and the same steps of opacity, in the accent; the bar is its black ground.
const MARK_DOTS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * Math.PI) / 6 - Math.PI / 2;
  return { cx: 20 + 9.5 * Math.cos(angle), cy: 20 + 9.5 * Math.sin(angle), opacity: 0.35 + (0.65 * i) / 11 };
});

function Mark() {
  return (
    <svg aria-hidden="true" width="32" height="32" viewBox="6 6 28 28" className="shrink-0">
      {MARK_DOTS.map((dot, i) => (
        <circle key={i} cx={dot.cx.toFixed(2)} cy={dot.cy.toFixed(2)} r="1.75" fill="var(--accent)" fillOpacity={dot.opacity.toFixed(2)} />
      ))}
    </svg>
  );
}

/**
 * The frame of every route: the top navigation, the content column, the toast host.
 *
 * The navigation is a bar of full-height square cells (docs/07-design.md, "Top navigation"): the
 * mark and name, the three areas, who is acting, the connection, the call to action. Under 720 px
 * the areas move into a list under the bar, opened by the menu cell.
 */
// With a rail the page's own sizes keep working: everything under it reads `--nav-h` as the bar plus the rail
// (36 px, 24 px in a window up to 800 px high), so panes fitted to the window, sticky columns and scroll margins clear both.
const RAIL_ROOT = '[--bar-h:var(--nav-h)] [--rail-h:36px] [@media(max-height:800px)]:[--rail-h:24px]';
const RAIL_BELOW = '[--nav-h:calc(var(--bar-h)_+_var(--rail-h))]';

export function PageShell({ area, identity, actions, width = 'default', register = 'tool', rail, children, className }: PageShellProps) {
  const connection = useConnection();
  const reduced = useReducedMotion();
  const campaignInProgress = useCampaignStore((state) => (state.campaignId && state.sentOfferIds.length > 0 ? state.campaignId : null));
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
    <div data-area={area} data-register={register} className={cn('relative isolate flex min-h-screen flex-col overflow-x-clip bg-surface-0 text-fg-1', rail ? RAIL_ROOT : null)}>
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
              // A campaign with offers out is where the brand is: "Brand" goes back to it, so a look
              // at the inbox does not lose it. A new brief starts from "Write a brief".
              const to = item.key === 'brand' && campaignInProgress ? `/brand/c/${encodeURIComponent(campaignInProgress)}` : item.to;
              return (
                <Link key={item.key} to={to} aria-current={current ? 'page' : undefined} className="nav-cell" onClick={() => setOpenAt(null)}>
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
                <Avatar id={identity.id ?? identity.name} name={identity.name} size="xs" />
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

      {rail ? <div className="sticky top-[var(--bar-h)] z-[9] shrink-0">{rail}</div> : null}

      <main className={cn('route-in relative mx-auto flex-1 px-4 pb-10 pt-7 md:px-8', widths[width], rail ? RAIL_BELOW : null, className)}>{children}</main>

      <div aria-hidden="true" className="tex-grain" />
      <ToastHost />
      <ScrollRestoration />
    </div>
  );
}
