import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface PhoneFrameProps {
  /** The preview: a video, an image or a placeholder. It fills the frame; give media `h-full w-full object-cover`. */
  children?: ReactNode;
  /** The frame's width in px or any CSS length. The height follows at 9:16. Default 220. */
  width?: number | string;
  /** One line under the frame. */
  caption?: ReactNode;
  className?: string;
}

/** A 9:16 frame for generated previews: `radius-lg`, a ring, an inner highlight and a soft floor shadow. */
export function PhoneFrame({ children, width = 220, caption, className }: PhoneFrameProps) {
  return (
    <figure className={cn('relative m-0 flex shrink-0 flex-col items-center gap-3', className)} style={{ width }}>
      <div className="relative w-full">
        {/* The floor shadow: a blurred ellipse under the frame. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] -bottom-3 h-6 rounded-[50%] bg-black opacity-90 blur-[14px]"
        />
        <div
          className="relative aspect-[9/16] w-full overflow-hidden rounded-lg bg-surface-1"
          style={{ boxShadow: '0 0 0 1px var(--rule-2), 0 0 0 5px var(--surface-1), 0 0 0 6px var(--rule-1), 0 30px 50px -28px rgba(0,0,0,0.95)' }}
        >
          {children}
          {/* The glass: a highlight along the top edge, over the media. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_0_0_1px_rgba(255,255,255,0.05)]" />
        </div>
      </div>
      {caption ? <figcaption className="max-w-full text-center text-label text-fg-3">{caption}</figcaption> : null}
    </figure>
  );
}
