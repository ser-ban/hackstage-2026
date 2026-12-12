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
  /** Which surface; marks the active item of the top-bar navigation. */
  area: 'brand' | 'inbox' | 'neutral';
  /** Who the viewer is, right side of the bar. */
  identity?: { name: string; detail?: string };
  /** Optional controls in the bar. */
  actions?: ReactNode;
  /** Content max width 720, 1120, or full bleed. */
  width?: 'narrow' | 'default' | 'wide';
  /**
   * `tool` (default) for working pages. `stage` for `/`, the composer before a brief is sent and
   * the studio header: the two lights are twice as strong and drift, and a dot grid sits behind the content.
   */
  register?: 'stage' | 'tool';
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

/** The mark: the ring of twelve dots at the centre of the match visual. */
function Mark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor" className="shrink-0">
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={(9 + Math.cos(a) * 6.4).toFixed(2)} cy={(9 + Math.sin(a) * 6.4).toFixed(2)} r={1.15} opacity={(0.3 + (0.7 * i) / 11).toFixed(2)} />;
      })}
    </svg>
  );
}

/** The frame of every route: top bar with the area navigation, light and grain, content column, toast host, footer. */
export function PageShell({ area, identity, actions, width = 'default', register = 'tool', children, className }: PageShellProps) {
  const connection = useConnection();
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const active = area !== 'neutral' ? area : pathname.startsWith('/studio') ? 'studio' : null;
  const reconnecting = connection.state === 'reconnecting';
  return (
    <div data-area={area} data-register={register} className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-surface-0 text-fg-1">
      {/* Behind everything: the two light sources, and on stage pages the dot grid. */}
      <div aria-hidden="true" className="tex-light" data-register={register} />
      {register === 'stage' ? <div aria-hidden="true" className="tex-dots" /> : null}

      <header className="topbar sticky top-0 z-sticky h-12 shrink-0">
        <div className={cn('mx-auto flex h-full items-center gap-3 px-4 md:px-8', width === 'wide' ? 'w-full' : 'w-col-content')}>
          <Link
            to="/"
            className="hit-44 press -ml-1.5 inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-1.5 text-[14px] font-[600] leading-5 tracking-[-0.01em] text-fg-1 no-underline hover:bg-tint-1"
          >
            <Mark />
            {APP_NAME}
          </Link>
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-rule-2" />
          {/* The area as a segmented control: one thumb slides to the active item, also across a route change. */}
          <nav className="seg-track inline-flex shrink-0 items-center gap-0.5 rounded-md p-0.5">
            {AREAS.map((item) => {
              const current = item.key === active;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    'press relative inline-flex h-6 items-center whitespace-nowrap rounded-[8px] px-2.5 text-[13px] font-[520] leading-[18px] no-underline',
                    current ? 'text-fg-1' : 'text-fg-3 hover:text-fg-1',
                  )}
                >
                  {current ? (
                    <motion.span layoutId="shell-area" aria-hidden="true" transition={reduced ? SLIDE_NONE : SLIDE} className="seg-thumb absolute inset-0 rounded-[8px]" />
                  ) : null}
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </nav>
          {/* The name and the navigation never shrink or wrap; the identity gives way first, inside its own box. */}
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-3">
            {actions}
            <span className="inline-flex shrink-0 items-center gap-2">
              {reconnecting ? (
                <span role="status" className="rise whitespace-nowrap text-[12px] font-[480] leading-4 text-fg-2">
                  Reconnecting.
                </span>
              ) : null}
              {/* The connection as a dot: green while the polls answer, grey and pulsing while they do not. */}
              <span aria-hidden="true" data-connection={connection.state} className="relative inline-flex h-1.5 w-1.5">
                <span className={cn('absolute -inset-[3px] rounded-full', reconnecting ? 'bg-tint-2' : 'bg-state-ok-wash')} />
                <span className={cn('relative h-1.5 w-1.5 rounded-full', reconnecting ? 'anim-pulse bg-fg-3' : 'bg-state-ok')} />
              </span>
            </span>
            {identity ? (
              <span
                className="hidden min-w-0 items-center gap-2 border-l border-rule-1 pl-3 sm:flex"
                title={identity.detail ? `${identity.name}, ${identity.detail}` : identity.name}
              >
                <Avatar id={identity.name} name={identity.name} size="xs" />
                <span className="hidden min-w-0 flex-col md:flex">
                  <span className="max-w-[220px] truncate text-[12px] font-[560] leading-[15px] text-fg-1">{identity.name}</span>
                  {identity.detail ? <span className="max-w-[220px] truncate text-[12px] font-[420] leading-[15px] text-fg-3">{identity.detail}</span> : null}
                </span>
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <main className={cn('route-in relative mx-auto flex-1 px-4 pb-10 pt-7 md:px-8', widths[width], className)}>{children}</main>

      <footer className={cn('relative mx-auto shrink-0 px-4 md:px-8', width === 'wide' ? 'w-full' : 'w-col-content')}>
        <div aria-hidden="true" className="rule-fade" />
        <p className="m-0 py-4 text-[12px] font-[420] leading-4 text-fg-3">{FOOTER}</p>
      </footer>

      <div aria-hidden="true" className="tex-grain" />
      <ToastHost />
      <ScrollRestoration />
    </div>
  );
}
