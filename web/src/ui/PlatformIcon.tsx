import { cn } from '@/lib/cn';

export interface PlatformIconProps {
  platform: 'instagram' | 'tiktok' | 'youtube';
  size?: 16 | 20 | 24;
  /** Adds the platform name as text. */
  withLabel?: boolean;
  className?: string;
}

const names = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' } as const;

/** Own simple monochrome glyphs in currentColor; no brand colours, no brand artwork. */
export function PlatformIcon({ platform, size = 20, withLabel = false, className }: PlatformIconProps) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const glyph =
    platform === 'instagram' ? (
      <svg {...common} aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4.5" />
        <circle cx="12" cy="12" r="3.5" />
        <circle cx="16.6" cy="7.4" r="0.6" fill="currentColor" />
      </svg>
    ) : platform === 'tiktok' ? (
      <svg {...common} aria-hidden="true">
        <path d="M13 4v10.5a3.5 3.5 0 1 1-3.5-3.5" />
        <path d="M13 4c.4 2.4 2 4 4.5 4.3" />
      </svg>
    ) : (
      <svg {...common} aria-hidden="true">
        <rect x="3" y="6" width="18" height="12" rx="3.5" />
        <path d="M10.5 9.5v5l4-2.5z" fill="currentColor" />
      </svg>
    );
  return (
    <span className={cn('inline-flex items-center gap-1.5 align-middle', className)} role={withLabel ? undefined : 'img'} aria-label={withLabel ? undefined : names[platform]}>
      {glyph}
      {withLabel ? <span>{names[platform]}</span> : null}
    </span>
  );
}
