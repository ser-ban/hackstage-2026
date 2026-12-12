import { cn } from '@/lib/cn';
import { FACE_COLS, FACE_ROWS, faceCell, facesUrl } from './faces';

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
  /** A named size, or a diameter in px where a screen's own rules give one (the inbox list: 44). */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  ring?: 'none' | 'example' | 'match';
  /**
   * The trial with faces: a profile of the example roster shows its face. Pass `false` for a
   * profile that is, or may be, a real account (the index lane): it always shows the monogram.
   */
  photo?: boolean;
  className?: string;
}

const sizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 72 } as const;

export function Avatar({ id, name, size = 'md', ring = 'none', photo, className }: AvatarProps) {
  const m = monogram(id, name);
  const px = typeof size === 'number' ? size : sizes[size];
  const cell = photo === false ? -1 : faceCell(id);
  return (
    <span
      role="img"
      aria-label={name}
      data-ring={ring}
      className={cn('relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-[600]', className)}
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
      {cell >= 0 ? (
        // The face lies over the monogram: until the picture has loaded, and if it never does, the initials show.
        <span
          aria-hidden="true"
          data-face={cell}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            backgroundImage: `url(${facesUrl})`,
            backgroundSize: `${FACE_COLS * px}px ${FACE_ROWS * px}px`,
            backgroundPosition: `-${(cell % FACE_COLS) * px}px -${Math.floor(cell / FACE_COLS) * px}px`,
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16)',
          }}
        />
      ) : null}
    </span>
  );
}
