import { cn } from '@/lib/cn';

// Ten hues, none between blue and red and none near the gold of the accent.
const HUES = [0, 18, 95, 140, 165, 190, 210, 225, 75, 350] as const;

/** FNV-1a, 32-bit. */
function fnv1a(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The same monogram everywhere, also for drawing on canvas: initials and the two colours. */
export function monogram(id: string, name: string): { initials: string; fill: string; text: string } {
  const words = name.trim().split(/\s+/).filter(Boolean);
  let initials = '';
  if (words.length >= 2) initials = Array.from(words[0])[0] + Array.from(words[1])[0];
  else if (words.length === 1) initials = Array.from(words[0]).slice(0, 2).join('');
  const hue = HUES[fnv1a(id) % HUES.length];
  return {
    initials: initials.toUpperCase(),
    fill: `hsl(${hue} 32% 22%)`,
    text: `hsl(${hue} 60% 84%)`,
  };
}

export interface AvatarProps {
  /** Hashed to pick the colour; same id, same colour, everywhere. */
  id: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: 'none' | 'example' | 'match';
  className?: string;
}

const sizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 72 } as const;

export function Avatar({ id, name, size = 'md', ring = 'none', className }: AvatarProps) {
  const m = monogram(id, name);
  const px = sizes[size];
  return (
    <span
      role="img"
      aria-label={name}
      data-ring={ring}
      className={cn('inline-flex shrink-0 select-none items-center justify-center rounded-full font-[600]', className)}
      style={{
        width: px,
        height: px,
        // The monogram fill, lit from the top, with a hairline that keeps the circle crisp on black.
        background: `linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0) 62%), ${m.fill}`,
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.10)',
        color: m.text,
        fontSize: Math.max(10, Math.round(px * 0.38)),
        lineHeight: 1,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
        outline:
          ring === 'example' ? '1px dashed var(--fg-3)' : ring === 'match' ? '1.5px solid var(--match)' : undefined,
        outlineOffset: ring === 'none' ? undefined : 2,
      }}
    >
      {m.initials}
    </span>
  );
}
